import { it, expect, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { automatic } from './anilist/sync/automatic';
import { POST } from './progress/route';
import { PATCH, GET } from './discussion/route';
const state = vi.hoisted(() => ({ db: {}, id: '' }));
vi.mock('@/lib/prisma', () => ({
  get prisma() {
    return state.db;
  },
}));
vi.mock('@/lib/auth', () => ({
  getUserFromRequest: async () => ({ id: state.id, _id: state.id }),
}));
vi.mock('@/lib/anilist', () => ({ getAniListMediaById: vi.fn() }));
it.skipIf(process.env.WAY_LOCAL_INTEGRATION !== '1')(
  'checks PostgreSQL sync, duplicate receipts and voting in a rolled-back transaction',
  async () => {
    if (new URL(process.env.DATABASE_URL!).hostname !== '127.0.0.1')
      throw Error('Local database required');
    const db = new PrismaClient();
    const rollback = new Error('rollback');
    try {
      await db
        .$transaction(async (tx) => {
          const { id } = await tx.user.create({
            data: {
              username: crypto.randomUUID(),
              aniSyncOwner: '9',
              anilistId: '9',
            },
          });
          state.id = id;
          state.db = new Proxy(tx, {
            get(target, key) {
              return key === '$transaction'
                ? (fn: (db: typeof tx) => unknown) => fn(tx)
                : Reflect.get(target, key);
            },
          });
          await tx.userAnimeStatus.create({
            data: { userId: id, animeId: 4, status: 'WATCHING' },
          });
          const result = await automatic(id, '9', 'pull', async () => ({
            Viewer: { id: 9 },
            MediaListCollection: {
              hasNextChunk: false,
              lists: [
                {
                  entries: [
                    {
                      media: { id: 4, genres: [], episodes: 12 },
                      status: 'COMPLETED',
                      score: 85,
                      progress: 12,
                      private: false,
                      updatedAt: 123,
                    },
                  ],
                },
              ],
            },
          }));
          expect(await result.json()).toMatchObject({ changed: true });
          expect(
            await tx.userAnimeStatus.findFirst({ where: { userId: id } })
          ).toMatchObject({ status: 'COMPLETED', score: 85, progress: 12 });
          const event =
            Date.now() + ':' + crypto.randomUUID().slice(0, -2) + '00';
          const old = Date.now() - 32 * 86400000;
          const expired = old + ':' + crypto.randomUUID();
          await tx.progressReceipt.create({
            data: { userId: id, eventId: expired, createdAt: new Date(old) },
          });
          const late = await POST(
            new Request('http://localhost/api/progress', {
              method: 'POST',
              headers: { 'x-way-owner': id, 'x-way-event': expired },
            })
          );
          expect(late.status).toBe(410);
          for (let n = 0; n < 2; n++) {
            const res = await POST(
              new Request('http://localhost/api/progress', {
                method: 'POST',
                headers: { 'x-way-owner': id, 'x-way-event': event },
                body: JSON.stringify({
                  type: 'progress',
                  seconds: 10,
                  entry: { id: '4', data_id: 4, episodeId: '1' },
                }),
              })
            );
            expect(res.status).toBe(204);
          }
          expect(
            await tx.episodeProgress.findFirst({ where: { userId: id } })
          ).toMatchObject({ seconds: 10 });
          expect(
            await tx.progressReceipt.count({ where: { userId: id } })
          ).toBe(1);
          const post = {
            id: crypto.randomUUID().replaceAll('-', '').slice(0, 24),
            animeId: '4',
          };
          await tx.discussion.create({
            data: {
              ...post,
              author: 'test',
              owner: 'other',
              spoiler: false,
              body: 'test',
            },
          });
          for (const value of [1, -1, 0]) {
            const res = await PATCH(
              new Request('http://localhost/api/discussion', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...post, value }),
              })
            );
            expect(res.status).toBe(200);
            const feed = await GET(
              new Request('http://localhost/api/discussion?animeId=4')
            );
            expect((await feed.json()).items[0]).toMatchObject({
              mine: value,
              votes: value,
            });
          }
          throw rollback;
        })
        .catch((e) => {
          if (e !== rollback) throw e;
        });
    } finally {
      await db.$disconnect();
    }
  }
);
