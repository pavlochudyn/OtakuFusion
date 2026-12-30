import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import type { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import { sandbox } from '@/server/testing/sandbox';
import { POST as register } from './auth/register/route';
import { PATCH as changePassword } from './user/change-password/route';
import { PATCH as updateProfile } from './user/update/route';
import {
  GET as getList,
  PUT as putList,
  DELETE as deleteList,
} from './list/[id]/route';
import { GET as getAlerts, PATCH as patchAlerts } from './notifications/route';

const state = vi.hoisted(() => ({
  db: {} as unknown,
  user: null as null | Record<string, unknown>,
  title: vi.fn(),
  schedule: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock('@/lib/prisma', () => ({
  get prisma() {
    return state.db;
  },
}));
vi.mock('@/lib/auth', () => ({ getUserFromRequest: async () => state.user }));
vi.mock('@/lib/anilist', () => ({
  getAniListMediaById: state.title,
  getAniListScheduleByDate: state.schedule,
}));

const origin = 'http://localhost:3001';
const call = (method: string, body?: unknown, from = origin) =>
  new NextRequest(origin + '/api', {
    method,
    headers: { origin: from },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const name = () => 'test_' + crypto.randomUUID().slice(0, 12).replace('-', '');
const person = (tx: Prisma.TransactionClient, data = {}) =>
  tx.user.create({ data: { username: name(), ...data } });
const id = (value = '21') => ({ params: Promise.resolve({ id: value }) });

beforeEach(() => {
  vi.stubEnv('AUTH_URL', origin);
  vi.stubEnv('AUTH_SECRET', 'test');
  vi.stubEnv('VERCEL', '');
  vi.stubEnv('TRUST_PROXY_IP', '0');
  state.title.mockResolvedValue({ id: 21, genres: [] });
  state.schedule.mockResolvedValue([]);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  state.user = null;
});
const live = it.skipIf(process.env.WAY_LOCAL_INTEGRATION !== '1');

it('refuses guests and other sites before touching the database', async () => {
  state.db = null;
  expect((await getAlerts(call('GET'))).status).toBe(401);
  expect((await patchAlerts(call('PATCH', { read: 'all' }))).status).toBe(401);
  expect((await putList(call('PUT', { score: 1 }), id())).status).toBe(401);
  expect((await updateProfile(call('PATCH', { bio: 'x' }))).status).toBe(401);
  expect((await changePassword(call('PATCH', {}))).status).toBe(401);
  const evil = 'https://evil.example';
  expect((await register(call('POST', {}, evil))).status).toBe(403);
  expect((await patchAlerts(call('PATCH', {}, evil))).status).toBe(403);
  state.user = { id: 'a' };
  expect((await putList(call('PUT', { score: 1 }, evil), id())).status).toBe(
    403
  );
});

live('registers a plain user and rejects a duplicate', () =>
  sandbox(state, async (tx) => {
    const username = name();
    const data = {
      username: username.toUpperCase(),
      email: username + '@Example.com',
      password: 'correct horse battery',
    };
    expect(
      (await register(call('POST', { ...data, role: 'ADMIN' }))).status
    ).toBe(400);
    expect(
      (await register(call('POST', { ...data, password: 'short' }))).status
    ).toBe(400);
    expect((await register(call('POST', data))).status).toBe(201);
    const saved = await tx.user.findUniqueOrThrow({ where: { username } });
    expect(saved.role).toBe('USER');
    expect(saved.email).toBe(username + '@example.com');
    expect(saved.emailVerified).toBeNull();
    expect(await bcrypt.compare(data.password, saved.passwordHash!)).toBe(true);
    // PostgreSQL aborts the transaction here, so this check comes last.
    expect((await register(call('POST', data))).status).toBe(409);
  })
);

live('changes a password only with the old one and signs devices out', () =>
  sandbox(state, async (tx) => {
    const user = await person(tx, {
      passwordHash: await bcrypt.hash('the old password', 4),
    });
    state.user = user;
    await tx.verificationToken.create({
      data: {
        identifier: 'reset:' + user.id,
        token: crypto.randomUUID(),
        expires: new Date(Date.now() + 60000),
      },
    });
    const change = (oldPassword: string, newPassword: string) =>
      changePassword(call('PATCH', { oldPassword, newPassword }));
    expect((await change('wrong', 'a brand new password')).status).toBe(400);
    expect((await change('the old password', 'short')).status).toBe(400);
    const read = () => tx.user.findUniqueOrThrow({ where: { id: user.id } });
    expect((await read()).passwordHash).toBe(user.passwordHash);

    expect(
      (await change('the old password', 'a brand new password')).status
    ).toBe(200);
    const after = await read();
    expect(
      await bcrypt.compare('a brand new password', after.passwordHash!)
    ).toBe(true);
    expect(after.sessionVersion).toBe(user.sessionVersion + 1);
    expect(
      await tx.verificationToken.count({
        where: { identifier: 'reset:' + user.id },
      })
    ).toBe(0);
  })
);

live('updates only the name and bio of the signed-in user', () =>
  sandbox(state, async (tx) => {
    const user = await person(tx);
    const other = await person(tx);
    state.user = user;
    for (const body of [
      {},
      { role: 'ADMIN' },
      { username: 'manage' },
      { bio: 'x'.repeat(501) },
    ])
      expect((await updateProfile(call('PATCH', body))).status).toBe(400);
    expect(
      (await updateProfile(call('PATCH', { bio: ' Hello ' }))).status
    ).toBe(200);
    expect(
      (await tx.user.findUniqueOrThrow({ where: { id: user.id } })).bio
    ).toBe('Hello');
    expect(
      (await tx.user.findUniqueOrThrow({ where: { id: other.id } })).bio
    ).toBeNull();
    expect(
      (await updateProfile(call('PATCH', { username: other.username }))).status
    ).toBe(409);
  })
);

live('keeps list changes inside one account and queues AniList sync', () =>
  sandbox(state, async (tx) => {
    const owner = name();
    const user = await person(tx, { anilistId: owner, aniSyncOwner: owner });
    const other = await person(tx);
    const animeId = 21;
    await tx.userAnimeStatus.create({
      data: { userId: other.id, animeId, status: 'DROPPED' },
    });
    state.user = user;
    for (const bad of ['0', 'x', '1e3'])
      expect((await getList(call('GET'), id(bad))).status).toBe(400);
    expect((await putList(call('PUT', { status: 'NOPE' }), id())).status).toBe(
      400
    );
    // A score needs a list entry first.
    expect((await putList(call('PUT', { score: 80 }), id())).status).toBe(409);

    expect(
      (await putList(call('PUT', { status: 'WATCHING' }), id())).status
    ).toBe(200);
    const res = await putList(call('PUT', { score: 80 }), id());
    expect(await res.json()).toMatchObject({ mine: 'WATCHING', score: 80 });
    const where = { userId_animeId: { userId: user.id, animeId } };
    expect(await tx.userAnimeStatus.findUnique({ where })).toMatchObject({
      dirtyStatus: true,
      dirtyScore: true,
    });

    expect((await deleteList(call('DELETE'), id())).status).toBe(200);
    expect(await tx.userAnimeStatus.findUnique({ where })).toBeNull();
    expect(
      await tx.userAnimeStatus.count({ where: { userId: other.id } })
    ).toBe(1);

    state.title.mockRejectedValue(Error());
    expect(
      (await putList(call('PUT', { status: 'PLANNED' }), id())).status
    ).toBe(422);
  })
);

live('creates each alert once and marks only own alerts as read', () =>
  sandbox(state, async (tx) => {
    const user = await person(tx);
    const other = await person(tx);
    state.user = user;
    expect(
      (await patchAlerts(call('PATCH', { animeId: 21, subscribe: true })))
        .status
    ).toBe(200);
    await tx.animeSubscription.updateMany({
      where: { userId: user.id },
      data: { since: new Date(Date.now() - 3600_000) },
    });
    const notice = (userId: string, episode: number) => ({
      userId,
      animeId: 21,
      episode,
      title: 'Title',
      airedAt: new Date(Date.now() - 60_000),
    });
    await tx.episodeNotice.createMany({
      data: [notice(user.id, 1), notice(user.id, 2), notice(other.id, 1)],
    });
    const read = async () => (await getAlerts(call('GET'))).json();
    const first = await read();
    expect(first).toMatchObject({
      unread: 2,
      subscriptions: [21],
      delayed: false,
    });
    expect(first.items).toHaveLength(2);
    expect((await read()).items).toHaveLength(2);

    await patchAlerts(call('PATCH', { read: first.items[0].id }));
    expect((await read()).unread).toBe(1);
    await patchAlerts(call('PATCH', { read: 'all' }));
    expect((await read()).unread).toBe(0);
    expect(
      await tx.episodeNotice.count({ where: { userId: other.id, read: false } })
    ).toBe(1);

    state.schedule.mockRejectedValue(Error());
    expect((await read()).delayed).toBe(true);
    await patchAlerts(call('PATCH', { animeId: 21, subscribe: false }));
    expect((await read()).subscriptions).toEqual([]);
  })
);
