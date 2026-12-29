import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from './route';
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  create: vi.fn(),
  session: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock('@/auth', () => ({ sessionCookieName: 'test' }));
vi.mock('next-auth/jwt', () => ({ getToken: mocks.session }));
vi.mock('@/lib/auth', () => ({
  getUserFromRequest: async () => ({ id: 'way', anilistId: '7' }),
}));
vi.mock('@/server/auth/limit', () => ({
  limited: () => false,
  sameOrigin: () => true,
}));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    userAnimeStatus: {
      findUnique: mocks.get,
      createMany: mocks.create,
      findMany: async () => [],
    },
  },
}));
const send = (data: unknown) =>
  POST(
    new Request('http://localhost/api/anilist/sync', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  );
const item = { animeId: 12, way: null, remote: 'CURRENT', direction: 'import' };
const media = { id: 12, genres: [], title: { userPreferred: 'Test' } };
function reply(data: unknown) {
  mocks.fetch.mockResolvedValueOnce(
    Response.json({ data: { Viewer: { id: 7 }, ...(data as object) } })
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', mocks.fetch);
  mocks.session.mockResolvedValue({
    sub: 'way',
    aniOwner: '7',
    aniAccess: 'test',
  });
});
afterEach(() => vi.unstubAllGlobals());
it('requires the linked account', async () => {
  mocks.session.mockResolvedValue({
    sub: 'way',
    aniOwner: '8',
    aniAccess: 'test',
  });
  expect((await send(item)).status).toBe(401);
  expect(mocks.fetch).not.toHaveBeenCalled();
});
it('previews without writes and skips private entries', async () => {
  reply({
    MediaListCollection: {
      hasNextChunk: false,
      lists: [
        {
          entries: [
            { media, status: 'CURRENT', private: false },
            { media: { ...media, id: 13 }, status: 'PAUSED', private: true },
          ],
        },
      ],
    },
  });
  const res = await send({ preview: true });
  expect(await res.json()).toMatchObject({
    skipped: 1,
    rows: [{ animeId: 12, way: null, remote: 'CURRENT' }],
  });
  expect(mocks.create).not.toHaveBeenCalled();
});
it('rejects stale changes', async () => {
  reply({
    Media: { ...media, mediaListEntry: { status: 'PAUSED', private: false } },
  });
  expect((await send(item)).status).toBe(409);
  expect(mocks.create).not.toHaveBeenCalled();
});
it('imports just one matching status', async () => {
  reply({
    Media: { ...media, mediaListEntry: { status: 'CURRENT', private: false } },
  });
  mocks.create.mockResolvedValue({ count: 1 });
  expect((await send(item)).status).toBe(200);
  expect(mocks.create).toHaveBeenCalledWith({
    data: [{ userId: 'way', animeId: 12, status: 'WATCHING' }],
    skipDuplicates: true,
  });
});
it('exports only the approved status', async () => {
  reply({ Media: { ...media, mediaListEntry: null } });
  mocks.get.mockResolvedValue({ status: 'PLANNED' });
  reply({ SaveMediaListEntry: { mediaId: 12, status: 'PLANNING' } });
  expect(
    (await send({ ...item, remote: null, way: 'PLANNED', direction: 'export' }))
      .status
  ).toBe(200);
  expect(JSON.parse(mocks.fetch.mock.calls[1][1].body).variables).toEqual({
    id: 12,
    status: 'PLANNING',
  });
});
it('does not overwrite rewatching', async () => {
  reply({
    Media: {
      ...media,
      mediaListEntry: { status: 'REPEATING', private: false },
    },
  });
  mocks.get.mockResolvedValue({ status: 'PLANNED' });
  expect(
    (
      await send({
        ...item,
        remote: 'REPEATING',
        way: 'PLANNED',
        direction: 'export',
      })
    ).status
  ).toBe(409);
  expect(mocks.fetch).toHaveBeenCalledTimes(1);
});
