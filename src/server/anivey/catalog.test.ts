import { afterEach, expect, it, vi } from 'vitest';
import { createCatalog } from './catalog';

const catalog = createCatalog('http://localhost:4000');
afterEach(() => {
  vi.unstubAllGlobals();
});

it('resolves a distinct internal ID for playback', async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ id: 42 }));
  vi.stubGlobal('fetch', request);
  expect(await catalog.resolveAniListId(1535)).toBe(42);
  expect(request.mock.calls[0][0].pathname).toBe('/api/v1/anilist/1535');
});

it.each([404, 409, 503])(
  'preserves HTTP %i without guessing an ID',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ ids: [1, 2] }, { status }))
    );
    await expect(catalog.resolveAniListId(1535)).rejects.toMatchObject({
      status,
    });
  }
);

it('rejects invalid IDs before requesting data', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(catalog.resolveAniListId(-1)).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
});

it('encodes user input and rejects malformed catalog results', async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ items: [{}] }));
  vi.stubGlobal('fetch', request);
  await expect(catalog.search('a&limit=1')).rejects.toThrow();
  expect(request.mock.calls[0][0].searchParams.getAll('limit')).toEqual(['50']);
});

it('keeps team posters from the catalog CDN and filters unrelated titles', async () => {
  const row = {
    anilist_id: 1,
    teams: ['Studio'],
    genres: ['Drama'],
    title_en: 'Test',
    poster:
      'https://cdn.anihub.in.ua/file/media-bucket-anihub/media/anime/posters/123/example.webp',
  };
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        Response.json({
          total: 4,
          items: [
            row,
            { ...row, anilist_id: 2, poster: 'https://example.com/image.jpg' },
            { ...row, teams: ['Other'] },
            { ...row, genres: ['Hentai'] },
          ],
        })
      )
  );
  const data = await catalog.teamTitles('Studio', 1, 4, 'score');
  expect(data.items.map((x) => x.poster)).toEqual([row.poster, '']);
});
