import { expect, it, vi, afterEach } from 'vitest';
import { createHomeLoader, startHomeFeeds } from './home';
import { getAniListMediaPage } from '@/lib/anilist';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/anilist', () => ({
  getAniListMediaPage: vi.fn(),
  mapAniListMediaToTrending: (x: unknown) => x,
  mapAniListMediaToSpotlight: (x: unknown) => x,
  mapAniListMediaToAnimeInfo: (x: unknown) => x,
}));
vi.mock('@/server/anivey/catalog', () => ({
  createCatalog: () => ({ browseLocal: async () => ({ items: [] }) }),
}));
afterEach(() => vi.resetAllMocks());
it('shares trending data and keeps healthy rows when one feed fails', async () => {
  const media = Array.from({ length: 24 }, (_, id) => ({
    id,
    poster: 'poster-' + id,
  }));
  vi.mocked(getAniListMediaPage)
    .mockResolvedValue({ media } as Awaited<
      ReturnType<typeof getAniListMediaPage>
    >)
    .mockResolvedValueOnce({ media } as Awaited<
      ReturnType<typeof getAniListMediaPage>
    >)
    .mockRejectedValueOnce(new Error('offline'));
  const data = startHomeFeeds(createHomeLoader());
  expect(getAniListMediaPage).toHaveBeenCalledTimes(7);
  expect(getAniListMediaPage).toHaveBeenCalledWith(
    expect.objectContaining({ format: 'MOVIE' })
  );
  expect(await data.ranked).toHaveLength(5);
  expect(await data.topAiring).toEqual([]);
  expect((await data.featured).trending).toEqual(media.slice(0, 12));
  expect((await data.featured).spotlights).toHaveLength(10);
  expect(await data.latestCompleted).toHaveLength(5);
});
it('streams new releases while the hero is pending', async () => {
  vi.mocked(getAniListMediaPage)
    .mockResolvedValue({ media: [{ id: 7 }] } as Awaited<
      ReturnType<typeof getAniListMediaPage>
    >)
    .mockImplementationOnce(() => new Promise(() => {}));
  expect(await startHomeFeeds(createHomeLoader()).topAiring).toEqual([
    { id: 7 },
  ]);
});

it('shares in-flight and healthy requests but retries a failed or degraded row', async () => {
  const load = createHomeLoader();
  const params = { sort: ['SCORE_DESC'] };
  const mock = vi.mocked(getAniListMediaPage);
  const media = [{ id: 1 }];
  mock
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce({ media, degraded: true } as Awaited<
      ReturnType<typeof getAniListMediaPage>
    >)
    .mockResolvedValue({ media } as Awaited<
      ReturnType<typeof getAniListMediaPage>
    >);
  await Promise.all([load(params), load(params)]);
  await load(params);
  await load(params);
  await load(params);
  expect(mock).toHaveBeenCalledTimes(3);
});
