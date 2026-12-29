import { it, expect, vi, beforeEach } from 'vitest';
import { POST, GET, PATCH, DELETE } from './route';
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  insertOne: vi.fn(),
  findOne: vi.fn(),
  deleteOne: vi.fn(),
  updateOne: vi.fn(),
  find: vi.fn(),
  countDocuments: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ getUserFromRequest: mocks.user }));
vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ has: () => true }) }));
vi.mock('@/lib/anilist', () => ({ getAniListMediaById: vi.fn() }));
vi.mock('mongoose', () => ({
  default: {
    connection: { db: { collection: () => mocks } },
    mongo: { ObjectId: class {} },
  },
}));
const post = { animeId: '147105', body: 'Hello', spoiler: true, rating: 8 };
const action = { animeId: post.animeId, id: '123456789012345678901234' };
function request(data: unknown, method = 'POST', site = 'same-origin') {
  return new Request('http://localhost/api/discussion', {
    method,
    headers: { 'content-type': 'application/json', 'sec-fetch-site': site },
    body: JSON.stringify(data),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({
    _id: 'viewer',
    username: 'Pavlo',
    role: 'USER',
  });
});
it('refuses guest posts', async () => {
  mocks.user.mockResolvedValue(null);
  expect((await POST(request(post))).status).toBe(401);
  expect(mocks.insertOne).not.toHaveBeenCalled();
});
it('rejects forged fields, empty text, invalid ratings and cross-site changes', async () => {
  for (const data of [
    { ...post, owner: 'someone' },
    { ...post, body: '  ' },
    { ...post, rating: 11 },
  ])
    expect((await POST(request(data))).status).toBe(400);
  expect((await POST(request(post, 'POST', 'cross-site'))).status).toBe(403);
});
it('uses the authenticated author for reviews and limits repeat posts', async () => {
  expect((await POST(request(post))).status).toBe(201);
  expect(mocks.insertOne).toHaveBeenCalledWith(
    expect.objectContaining({ ...post, owner: 'viewer', author: 'Pavlo' })
  );
  mocks.findOne.mockResolvedValue({});
  expect((await POST(request(post))).status).toBe(429);
});
it('restricts removal to the author unless admin', async () => {
  mocks.deleteOne.mockResolvedValue({ deletedCount: 0 });
  expect((await DELETE(request(action, 'DELETE'))).status).toBe(404);
  expect(mocks.deleteOne.mock.calls[0][0]).toMatchObject({
    owner: 'viewer',
    animeId: post.animeId,
  });
  mocks.user.mockResolvedValue({ role: 'ADMIN', _id: 'admin' });
  mocks.deleteOne.mockResolvedValue({ deletedCount: 1 });
  expect((await DELETE(request(action, 'DELETE'))).status).toBe(200);
  expect(mocks.deleteOne.mock.calls[1][0]).not.toHaveProperty('owner');
});
it('stores one vote per account and excludes the author', async () => {
  mocks.updateOne.mockResolvedValue({ matchedCount: 1 });
  expect((await PATCH(request({ ...action, value: -1 }, 'PATCH'))).status).toBe(
    200
  );
  expect(mocks.updateOne).toHaveBeenCalledWith(
    expect.objectContaining({ owner: { $ne: 'viewer' } }),
    { $set: { 'votes.viewer': -1 } }
  );
  expect((await PATCH(request({ ...action, value: 3 }, 'PATCH'))).status).toBe(
    400
  );
});
it('returns public fields and aggregate vote counts only', async () => {
  const cursor = {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    toArray: async () => [
      {
        ...post,
        _id: action.id,
        created: new Date(),
        owner: 'private',
        author: 'Author',
        votes: { viewer: 1, another: -1 },
      },
    ],
  };
  mocks.find.mockReturnValue(cursor);
  mocks.countDocuments.mockResolvedValue(1);
  const data = await (
    await GET(
      new Request('http://localhost/api/discussion?animeId=147105&tab=reviews')
    )
  ).json();
  expect(data.items[0]).toMatchObject({ mine: 1, votes: 0, canDelete: false });
  expect(data.items[0]).not.toHaveProperty('owner');
  expect(mocks.find).toHaveBeenCalledWith({
    animeId: post.animeId,
    rating: { $ne: null },
  });
});
