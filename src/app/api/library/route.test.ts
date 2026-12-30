import { it, vi, expect } from 'vitest';
import { GET } from './route';
const query = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth', () => ({
  getUserFromRequest: async () => ({ id: 'a' }),
}));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    userAnimeStatus: {
      findMany: async () =>
        Array.from({ length: 51 }, (_, i) => ({ animeId: i + 1 })),
    },
  },
}));
vi.mock('@/lib/anilist/client', () => ({ anilistRequest: query }));
vi.mock('@/lib/anilist', () => ({
  mapAniListMediaToAnimeInfo: (m: unknown) => m,
}));
it('batches 51 cards, preserves order and isolates failed batches', async () => {
  query
    .mockResolvedValueOnce({
      Page: { media: [{ id: 2, genres: ['Hentai'] }, { id: 3 }, { id: 1 }] },
    })
    .mockRejectedValueOnce(Error());
  const rows = await (
    await GET(new Request('http://localhost/api/library?cards'))
  ).json();
  expect(query).toHaveBeenCalledTimes(2);
  expect(query.mock.calls[1][1]).toEqual({ ids: [51] });
  expect(rows[0].anime.id).toBe(1);
  expect(rows[1].anime.id).toBe(3);
  expect(rows.at(-1)).toEqual({ animeId: 51, anime: null });
});

it('rejects malformed or oversized card batches before calling AniList', async () => {
  for (const ids of [
    '0',
    '1,x',
    Array.from({ length: 51 }, (_, i) => i + 1).join(','),
  ]) {
    const response = await GET(
      new Request('http://localhost/api/library?cards&ids=' + ids)
    );
    expect(response.status).toBe(400);
  }
});
