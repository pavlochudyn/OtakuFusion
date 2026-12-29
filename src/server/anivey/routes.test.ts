import { afterEach, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/anivey/search/route';
import { GET as match } from '@/app/api/anikoto/match/route';
vi.mock('@/server/anikoto/matchCatalog', () => ({
  matchAnikotoCatalogCached: async () => {
    throw Error('private data');
  },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('does not expose provider details', async () => {
  const r = await match(new Request('https://web.example/?title=Test'));
  expect(r.status).toBe(502);
  expect(await r.json()).toEqual({
    success: false,
    error: 'anikoto_match_failed',
  });
});
it.each(['', '?q=a', '?q=test&q=other', '?q=' + 'a'.repeat(101)])(
  'rejects invalid input %s',
  async (suffix) => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    expect(
      (await GET(new Request('https://web.example/' + suffix))).status
    ).toBe(400);
    expect(request).not.toHaveBeenCalled();
  }
);
it.each([
  { id: 1, genres: 'bad' },
  { id: 1 },
  { id: 1, genres: [], synonyms: [5] },
])('rejects malformed metadata', async (row) => {
  vi.stubEnv('ANIVEY_API_URL', 'https://catalog.example');
  vi.stubEnv('ANIVEY_SEARCH', 'on');
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          items: [{ anilist_id: 1, title_en: 'Example', title_uk: null }],
        })
      )
      .mockResolvedValueOnce(
        Response.json({ data: { Page: { media: [row] } } })
      )
  );
  const r = await GET(new Request('https://web.example/?q=test'));
  expect(r.status).toBe(503);
  expect(r.headers.get('Cache-Control')).toBe('no-store');
  expect(await r.json()).toEqual([]);
});
