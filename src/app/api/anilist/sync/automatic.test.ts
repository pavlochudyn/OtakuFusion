import { it, expect, vi, beforeEach } from 'vitest';
import { advance } from '@/features/profile/lib/episode-sync';
import { automatic, SyncUnavailable } from './automatic';
const db = vi.hoisted(() => ({
  user: { findFirstOrThrow: vi.fn(), updateMany: vi.fn() },
  userAnimeStatus: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    updateMany: vi.fn(),
    createMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));
vi.mock('@/lib/prisma', () => ({ prisma: db }));
const local = {
  id: 'a',
  animeId: 4,
  updatedAt: new Date(),
  status: 'WATCHING',
  score: 85,
  progress: 3,
  dirtyScore: true,
};
const remote = {
  private: false,
  updatedAt: 123,
  progress: 5,
  score: 75,
  status: 'CURRENT',
};
const media = { id: 4, genres: [], episodes: 12 };
const Viewer = { id: 9 };
beforeEach(() => {
  vi.resetAllMocks();
  db.user.findFirstOrThrow.mockResolvedValue({
    aniSyncOwner: '9',
    aniSyncAt: null,
  });
  db.userAnimeStatus.findFirst.mockResolvedValue(local);
});
it('completes only a known finale and never moves backwards', () => {
  expect(advance(null, 12, 12)?.status).toBe('COMPLETED');
  expect(advance(null, 12, null)?.status).toBe('WATCHING');
  expect(advance({ status: 'WATCHING', progress: 10 }, 3, 12)).toBeNull();
  expect(advance(null, 13, 12)).toBeNull();
});
it('exports only the edited score and reconciles remote progress', async () => {
  const query = vi
    .fn()
    .mockResolvedValueOnce({
      Viewer,
      Media: { ...media, mediaListEntry: remote },
    })
    .mockResolvedValueOnce({
      SaveMediaListEntry: { ...remote, mediaId: 4, score: 85 },
    });
  await automatic('u', '9', 'tick', query);
  expect(query.mock.calls[1][1]).toEqual({ id: 4, scoreRaw: 85 });
  expect(db.userAnimeStatus.updateMany.mock.calls[0][0].data).toMatchObject({
    progress: 5,
    dirtyScore: false,
    score: 85,
  });
});
it('never sends changes to a private entry', async () => {
  const query = vi.fn().mockResolvedValue({
    Viewer,
    Media: { ...media, mediaListEntry: { ...remote, private: true } },
  });
  await automatic('u', '9', 'tick', query);
  expect(query).toHaveBeenCalledTimes(1);
});
it('keeps the queued edit when the mutation fails', async () => {
  const query = vi
    .fn()
    .mockResolvedValueOnce({
      Viewer,
      Media: { ...media, mediaListEntry: null },
    })
    .mockRejectedValueOnce(Error());
  const result = await automatic('u', '9', 'tick', query);
  expect(await result.json()).toMatchObject({ more: true, deferred: true });
  expect(db.userAnimeStatus.updateMany.mock.calls[0][0].data).toEqual({
    retryAt: expect.any(Date),
    updatedAt: local.updatedAt,
  });
  expect(db.userAnimeStatus.findFirst.mock.calls[0][0].where.AND[0].OR).toEqual(
    [{ retryAt: null }, { retryAt: { lte: expect.any(Date) } }]
  );
});
it('does not defer an individual title for a global outage', async () => {
  await expect(
    automatic('u', '9', 'tick', async () => {
      throw new SyncUnavailable();
    })
  ).rejects.toThrow();
  expect(db.userAnimeStatus.updateMany).not.toHaveBeenCalled();
});
it('imports public entries with scores and progress', async () => {
  db.userAnimeStatus.findFirst.mockResolvedValue(null);
  db.userAnimeStatus.findMany.mockResolvedValue([]);
  db.userAnimeStatus.createMany.mockResolvedValue({ count: 1 });
  db.user.updateMany.mockResolvedValue({ count: 1 });
  db.$transaction.mockImplementation((fn) => fn(db));
  await automatic('u', '9', 'pull', async () => ({
    Viewer,
    MediaListCollection: {
      hasNextChunk: false,
      lists: [
        {
          entries: [
            { media, ...remote },
            { media: { ...media, id: 5 }, ...remote, private: true },
          ],
        },
      ],
    },
  }));
  expect(db.userAnimeStatus.createMany.mock.calls[0][0].data).toEqual([
    { userId: 'u', animeId: 4, status: 'WATCHING', progress: 5, score: 75 },
  ]);
});
