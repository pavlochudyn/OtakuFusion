import { beforeEach, expect, it, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { DELETE, GET, POST } from './route';

const state = vi.hoisted(() => ({
  db: null as unknown,
  user: null as null | { id: string },
  title: vi.fn(),
  cards: vi.fn(),
}));
vi.mock('@/lib/prisma', () => ({
  get prisma() {
    return state.db;
  },
}));
vi.mock('@/lib/auth', () => ({ getUserFromRequest: async () => state.user }));
vi.mock('@/lib/anilist/getMediaById', () => ({
  getAniListMediaById: state.title,
}));
vi.mock('@/lib/anilist/getMediaCards', () => ({
  getAniListMediaCards: state.cards,
}));

const url = 'http://localhost/api/favorites';
const add = (animeId: string) =>
  POST(new Request(url, { method: 'POST', body: JSON.stringify({ animeId }) }));
const remove = (id: string) =>
  DELETE(new Request(url + '?animeId=' + id, { method: 'DELETE' }));
beforeEach(() => {
  vi.resetAllMocks();
  state.user = null;
});

it('requires a session and a valid title', async () => {
  expect((await GET()).status).toBe(401);
  expect((await add('1')).status).toBe(401);
  expect((await remove('1')).status).toBe(401);
  state.user = { id: 'a' };
  for (const id of ['0', '01', 'x', '-1'])
    expect((await add(id)).status).toBe(400);
  state.title.mockRejectedValue(Error());
  expect((await add('1')).status).toBe(404);
});

// Real connections are needed to prove concurrency, so this test commits a
// temporary account and removes it afterwards.
it.skipIf(process.env.WAY_LOCAL_INTEGRATION !== '1')(
  'keeps every bookmark when many change at once',
  async () => {
    if (new URL(process.env.DATABASE_URL!).hostname !== '127.0.0.1')
      throw Error('Local database required');
    const db = new PrismaClient();
    const { id } = await db.user.create({
      data: { username: 'test_' + crypto.randomUUID() },
    });
    try {
      state.db = db;
      state.user = { id };
      const saved = async () =>
        (await db.user.findUniqueOrThrow({ where: { id } })).favoriteAnimeIds;
      const ids = Array.from({ length: 12 }, (_, i) => String(i + 1));
      await Promise.all(ids.map(add));
      expect((await saved()).sort()).toEqual([...ids].sort());
      await Promise.all([...ids.slice(0, 6).map(remove), add('50'), add('7')]);
      expect((await saved()).sort()).toEqual([...ids.slice(6), '50'].sort());

      // 50 loaded, 7 blocked, the rest unavailable.
      state.cards.mockResolvedValue(
        new Map([
          [50, { id: 50, title: { english: 'Loaded' } }],
          [7, null],
        ])
      );
      const { favorites } = await (await GET()).json();
      const titles = favorites.map((x: { title: string }) => x.title);
      expect(titles).toContain('Loaded');
      expect(titles).toContain('Anime #8');
      expect(titles).not.toContain('Anime #7');
      expect(titles).toHaveLength(6);
    } finally {
      await db.user.delete({ where: { id } });
      await db.$disconnect();
    }
  }
);
