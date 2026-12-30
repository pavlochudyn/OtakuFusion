import { it, expect, vi, beforeEach } from 'vitest';
import { POST, GET, PATCH, DELETE } from './route';
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  create: vi.fn(),
  findFirst: vi.fn(),
  deleteMany: vi.fn(),
  vote: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
}));
vi.mock('@/lib/auth', () => ({ getUserFromRequest: mocks.user }));
vi.mock('next/headers', () => ({ cookies: async () => ({ has: () => true }) }));
vi.mock('@/lib/anilist', () => ({ getAniListMediaById: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { discussion: mocks, $executeRaw: mocks.vote },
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
  expect(mocks.create).not.toHaveBeenCalled();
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
  expect(mocks.create).toHaveBeenCalledWith({
    data: expect.objectContaining({
      ...post,
      owner: 'viewer',
      author: 'Pavlo',
    }),
  });
  mocks.findFirst.mockResolvedValue({});
  expect((await POST(request(post))).status).toBe(429);
});
it('restricts removal to the author unless admin', async () => {
  mocks.deleteMany.mockResolvedValue({ count: 0 });
  expect((await DELETE(request(action, 'DELETE'))).status).toBe(404);
  expect(mocks.deleteMany.mock.calls[0][0].where).toMatchObject({
    owner: 'viewer',
    animeId: post.animeId,
  });
  mocks.user.mockResolvedValue({ role: 'ADMIN', _id: 'admin' });
  mocks.deleteMany.mockResolvedValue({ count: 1 });
  expect((await DELETE(request(action, 'DELETE'))).status).toBe(200);
  expect(mocks.deleteMany.mock.calls[1][0].where).not.toHaveProperty('owner');
});
it('stores one vote per account and excludes the author', async () => {
  mocks.vote.mockResolvedValue(1);
  expect((await PATCH(request({ ...action, value: -1 }, 'PATCH'))).status).toBe(
    200
  );
  expect(mocks.vote.mock.calls[0].slice(1)).toEqual([
    -1,
    'viewer',
    'viewer',
    -1,
    action.id,
    post.animeId,
    'viewer',
  ]);
  expect(mocks.vote.mock.calls[0][0].join('')).toContain('owner<>');
  expect((await PATCH(request({ ...action, value: 3 }, 'PATCH'))).status).toBe(
    400
  );
});
it('returns public fields and aggregate vote counts only', async () => {
  mocks.findMany.mockResolvedValue([
    {
      ...post,
      id: action.id,
      created: new Date(),
      owner: 'private',
      author: 'Author',
      votes: { viewer: 1, another: -1 },
    },
  ]);
  mocks.count.mockResolvedValue(1);
  const data = await (
    await GET(
      new Request('http://localhost/api/discussion?animeId=147105&tab=reviews')
    )
  ).json();
  expect(data.items[0]).toMatchObject({ mine: 1, votes: 0, canDelete: false });
  expect(data.items[0]).not.toHaveProperty('owner');
  expect(mocks.findMany.mock.calls[0][0].where).toEqual({
    animeId: post.animeId,
    rating: { not: null },
  });
});
