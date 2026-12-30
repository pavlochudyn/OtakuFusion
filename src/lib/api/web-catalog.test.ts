import { it, expect, vi, afterEach, beforeEach } from 'vitest';
import { catalogTitle, catalogSchedule, catalogPage } from './web-catalog';
import {
  getAniListMediaPage,
  getAniListSearchPage,
  getAniListScheduleByDate,
} from '@/lib/anilist';
import { GET } from '@/app/api/anivey/catalog/[resource]/route';
const media = {
  id: 1535,
  aniveyId: 1,
  genres: ['Mystery'],
  title: { english: 'Death Note' },
  teams: ['Voice'],
};
const call = vi.fn();
beforeEach(() => {
  vi.stubEnv('ANIVEY_API_URL', 'http://localhost:4001');
  vi.stubEnv('ANIVEY_CATALOG', 'on');
  vi.stubEnv('ANIVEY_SEARCH', 'on');
  vi.stubGlobal('fetch', call);
});
vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_cache: (read: unknown) => read }));
afterEach(() => {
  call.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('preserves genre filters, order and pagination through AniVey', async () => {
  call.mockResolvedValueOnce(
    Response.json({
      media: [media, { ...media, genres: ['Hentai'] }],
      pageInfo: { currentPage: 2, lastPage: 5, hasNextPage: true },
    })
  );
  const value = await getAniListMediaPage({
    page: 2,
    genre: 'Action',
    format: 'MOVIE',
    sort: ['SCORE_DESC'],
    perPage: 24,
  });
  expect(value.media).toHaveLength(1);
  expect(value.pageInfo?.lastPage).toBe(5);
  const url = call.mock.calls[0][0];
  expect(url.pathname).toBe('/api/v1/web/browse');
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    genre: 'Action',
    format: 'MOVIE',
    page: '2',
    perPage: '24',
    sort: 'SCORE_DESC',
  });
  expect(call).toHaveBeenCalledOnce();
});
it('uses the same-origin browser route for search', async () => {
  vi.stubGlobal('window', {});
  call.mockResolvedValueOnce(Response.json({ media: [media] }));
  expect(
    (await getAniListSearchPage({ search: 'Death Note' })).media?.[0].id
  ).toBe(1535);
  expect(call.mock.calls[0][0]).toContain('/api/anivey/catalog/search?');
  expect(call.mock.calls[0][0]).not.toContain('4001');
});
it('preserves title identity, team and internal ID', async () => {
  call.mockResolvedValueOnce(Response.json(media));
  expect(await catalogTitle(1535)).toMatchObject(media);
});
it.each([404, 409])('never falls through HTTP %i', async (status) => {
  call.mockResolvedValueOnce(new Response(null, { status }));
  await expect(catalogTitle(1535)).rejects.toMatchObject({ status });
  expect(call).toHaveBeenCalledOnce();
});
it('rejects ID mismatch', async () => {
  call.mockResolvedValueOnce(Response.json(media));
  await expect(catalogTitle(20)).rejects.toMatchObject({ status: 409 });
});
it('maps schedule to the existing watch links and UTC dates', async () => {
  call.mockResolvedValueOnce(
    Response.json({
      airingSchedules: [
        {
          media,
          episode: 3,
          airingAt: Date.parse('2026-12-26T00:00:00Z') / 1000,
        },
      ],
    })
  );
  expect(await getAniListScheduleByDate('2026-12-26')).toMatchObject([
    { id: '1535', time: '00:00:00', episode_no: 3 },
  ]);
});
it('does not request malformed dates', async () => {
  expect(() => catalogSchedule('2026-02-31')).toThrow();
  expect(call).not.toHaveBeenCalled();
});
it('permits rollback on temporary outages', async () => {
  call.mockResolvedValueOnce(new Response(null, { status: 503 }));
  expect(await catalogPage({})).toBeNull();
});
it('does not proxy arbitrary resources', async () => {
  const r = await GET(new Request('https://web.example/'), {
    params: Promise.resolve({ resource: 'status' }),
  });
  expect(r.status).toBe(400);
  expect(call).not.toHaveBeenCalled();
});

it('does not cache a degraded response on the browser route', async () => {
  call.mockResolvedValueOnce(
    Response.json({
      media: [media],
      degraded: true,
      pageInfo: { currentPage: 1, hasNextPage: false },
    })
  );
  const r = await GET(new Request('https://web.example/?page=1'), {
    params: Promise.resolve({ resource: 'browse' }),
  });
  expect(r.status).toBe(200);
  expect(r.headers.get('cache-control')).toContain('no-store');
  expect(call.mock.calls[0][1].cache).toBe('no-store');
});
