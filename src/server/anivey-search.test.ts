import { afterEach, expect, it, vi } from 'vitest';
import { searchAniVey } from './anivey-search';

afterEach(() => {
  vi.unstubAllGlobals();
});
it('uses AniList IDs, preserves Ukrainian aliases and rejects blocked or unrelated media', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        items: [1535, null, 50].map((anilist_id) => ({
          anilist_id,
          title_en: 'Death Note',
          title_uk: 'Зошит смерті',
        })),
      })
    )
    .mockResolvedValueOnce(
      Response.json({
        data: {
          Page: {
            media: [
              { id: 1535, genres: [] },
              { id: 50, genres: ['Hentai'] },
              { id: 1, genres: [] },
            ],
          },
        },
      })
    );
  vi.stubGlobal('fetch', fetchMock);
  const items = await searchAniVey('Зошит', 'http://localhost:4000');
  expect(items).toHaveLength(1);
  expect(items[0].id).toBe(1535);
  expect(items[0].synonyms).toContain('Зошит смерті');
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).variables.ids).toEqual([
    1535, 50,
  ]);
});
it('skips the second request when no title maps to an AniList ID', async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [] }));
  vi.stubGlobal('fetch', fetchMock);
  expect(await searchAniVey('missing', 'http://localhost:4000')).toEqual([]);
  expect(fetchMock).toHaveBeenCalledOnce();
});
