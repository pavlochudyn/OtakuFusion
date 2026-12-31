import { beforeEach, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/errors/ApiError';
import { getAniListMediaCards } from './getMediaCards';

const mocks = vi.hoisted(() => ({ catalog: vi.fn(), anilist: vi.fn() }));
vi.mock('@/lib/api/web-catalog', () => ({ catalogTitle: mocks.catalog }));
vi.mock('./client', () => ({ anilistRequest: mocks.anilist }));
beforeEach(() => vi.resetAllMocks());
const range = (from: number, n: number) =>
  Array.from({ length: n }, (_, i) => from + i);

it('asks AniList once per 50 titles missing from our catalog', async () => {
  mocks.catalog.mockImplementation(async (id: number) =>
    id <= 1010 ? { id } : null
  );
  mocks.anilist.mockImplementation(async (_: string, v: { ids: number[] }) => ({
    Page: { media: v.ids.map((id) => ({ id })) },
  }));
  const cards = await getAniListMediaCards(range(1001, 70));
  expect(cards.size).toBe(70);
  expect(mocks.anilist.mock.calls.map((x) => x[1].ids.length)).toEqual([
    50, 10,
  ]);
  // Full catalog titles stay in memory for the next request.
  mocks.catalog.mockClear();
  await getAniListMediaCards([1001]);
  expect(mocks.catalog).not.toHaveBeenCalled();
});

it('asks again for a title that came back incomplete', async () => {
  mocks.catalog.mockResolvedValue({ id: 3001, degraded: true });
  expect((await getAniListMediaCards([3001])).size).toBe(1);
  await getAniListMediaCards([3001]);
  expect(mocks.catalog).toHaveBeenCalledTimes(2);
});

it('separates blocked titles from unavailable ones', async () => {
  mocks.catalog.mockImplementation(async (id: number) => {
    if (id === 2001) throw new ApiError('no', 404, 'CONTENT_BLOCKED');
    throw new ApiError('no', 404);
  });
  mocks.anilist.mockResolvedValue({
    Page: { media: [{ id: 2002, genres: ['Hentai'] }] },
  });
  const cards = await getAniListMediaCards([2001, 2002, 2003]);
  expect(cards.get(2001)).toBeNull();
  expect(cards.get(2002)).toBeNull();
  expect(cards.has(2003)).toBe(false);
});

it('stops after the first failed batch', async () => {
  mocks.catalog.mockResolvedValue(null);
  mocks.anilist.mockRejectedValue(Error('busy'));
  expect((await getAniListMediaCards(range(3001, 120))).size).toBe(0);
  expect(mocks.anilist).toHaveBeenCalledTimes(1);
});
