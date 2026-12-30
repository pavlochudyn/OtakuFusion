import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PrismaClient, type Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import { createResetLink, resetPassword } from './password-reset';
import { DELETE as removeAccount } from '@/app/api/user/delete-account/route';
import {
  POST as report,
  DELETE as dismiss,
} from '@/app/api/discussion/report/route';

const state = vi.hoisted(() => ({
  db: {},
  user: null as null | { id: string; username: string; role: string },
  removed: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/prisma', () => ({
  get prisma() {
    return state.db;
  },
}));
vi.mock('@/lib/auth', () => ({ getUserFromRequest: async () => state.user }));
vi.mock('@/lib/env', () => ({
  env: {
    CLOUDINARY_CLOUD_NAME: 'test',
    CLOUDINARY_API_KEY: 'test',
    CLOUDINARY_API_SECRET: 'test',
  },
}));
vi.mock('cloudinary', () => ({
  v2: { api: { delete_resources_by_prefix: state.removed } },
}));

const origin = 'http://localhost:3001';
const call = (method: string, body: unknown, from = origin) =>
  new Request(origin + '/api', {
    method,
    headers: { origin: from },
    body: JSON.stringify(body),
  });
const hex = () =>
  Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');

/** Runs against the local PostgreSQL and always rolls back. */
async function sandbox(run: (tx: Prisma.TransactionClient) => Promise<void>) {
  if (new URL(process.env.DATABASE_URL!).hostname !== '127.0.0.1')
    throw Error('Local database required');
  const db = new PrismaClient();
  const rollback = new Error('rollback');
  try {
    await db
      .$transaction(
        async (tx) => {
          state.db = new Proxy(tx, {
            get: (target, key) =>
              key === '$transaction'
                ? (work: unknown) =>
                    typeof work === 'function'
                      ? work(tx)
                      : Promise.all(work as Promise<unknown>[])
                : Reflect.get(target, key),
          });
          await run(tx);
          throw rollback;
        },
        { timeout: 20000 }
      )
      .catch((e) => {
        if (e !== rollback) throw e;
      });
  } finally {
    await db.$disconnect();
  }
}
const password = 'correct horse battery';
async function person(tx: Prisma.TransactionClient, data = {}) {
  const username = 'test_' + hex().slice(0, 12);
  return tx.user.create({
    data: {
      username,
      email: username + '@example.com',
      passwordHash: await bcrypt.hash(password, 4),
      ...data,
    },
  });
}
const post = (tx: Prisma.TransactionClient, owner: string, votes = {}) =>
  tx.discussion.create({
    data: {
      id: hex(),
      animeId: '21',
      owner,
      author: 'Someone',
      body: 'Text',
      spoiler: false,
      votes,
    },
  });

beforeEach(() => vi.stubEnv('AUTH_URL', origin));
afterEach(() => {
  vi.unstubAllEnvs();
  state.user = null;
  state.removed.mockReset();
});
const live = it.skipIf(process.env.WAY_LOCAL_INTEGRATION !== '1');

live('resets a password once, hides the token and signs devices out', () =>
  sandbox(async (tx) => {
    const user = await person(tx);
    const link = new URL((await createResetLink(user.email!))!);
    expect(link.pathname).toBe('/auth/reset-password');
    expect(link.search).toBe('');
    const token = link.hash.slice(1);
    const saved = await tx.verificationToken.findFirstOrThrow({
      where: { identifier: 'reset:' + user.id },
    });
    expect(saved.token).not.toContain(token);

    expect(await resetPassword('x'.repeat(43), 'a brand new password')).toBe(
      false
    );
    expect(await resetPassword(token, 'a brand new password')).toBe(true);
    expect(await resetPassword(token, 'another password here')).toBe(false);
    const after = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(
      await bcrypt.compare('a brand new password', after.passwordHash!)
    ).toBe(true);
    expect(after.sessionVersion).toBe(user.sessionVersion + 1);
    expect(after.emailVerified).not.toBeNull();
  })
);

live('refuses expired links, email codes and accounts without a password', () =>
  sandbox(async (tx) => {
    const user = await person(tx);
    const token = new URL((await createResetLink(user.email!))!).hash.slice(1);
    await tx.verificationToken.updateMany({
      where: { identifier: 'reset:' + user.id },
      data: { expires: new Date(Date.now() - 1000) },
    });
    expect(await resetPassword(token, 'a brand new password')).toBe(false);
    await tx.verificationToken.updateMany({
      where: { identifier: 'reset:' + user.id },
      data: {
        identifier: 'email:' + user.id,
        expires: new Date(Date.now() + 60000),
      },
    });
    expect(await resetPassword(token, 'a brand new password')).toBe(false);
    const google = await person(tx, { passwordHash: null });
    expect(await createResetLink(google.email!)).toBeNull();
    expect(
      await createResetLink('nobody-' + hex() + '@example.com')
    ).toBeNull();
  })
);

live('deletes an account with everything it left behind', () =>
  sandbox(async (tx) => {
    const user = await person(tx);
    const other = await person(tx);
    const mine = await post(tx, user.id);
    const theirs = await post(tx, other.id, { [user.id]: 1, keep: -1 });
    await tx.discussionReport.create({
      data: { discussionId: theirs.id, userId: user.id, reason: 'spam' },
    });
    await createResetLink(user.email!);
    state.user = user;

    expect((await removeAccount(call('DELETE', {}))).status).toBe(400);
    expect(
      (await removeAccount(call('DELETE', { confirm: 'wrong' }))).status
    ).toBe(400);
    expect(await tx.user.count({ where: { id: user.id } })).toBe(1);

    expect(
      (await removeAccount(call('DELETE', { confirm: password }))).status
    ).toBe(200);
    expect(await tx.user.count({ where: { id: user.id } })).toBe(0);
    expect(await tx.discussion.count({ where: { id: mine.id } })).toBe(0);
    const left = await tx.discussion.findUniqueOrThrow({
      where: { id: theirs.id },
      include: { reports: true },
    });
    expect(left.votes).toEqual({ keep: -1 });
    expect(left.reports).toEqual([]);
    expect(
      await tx.verificationToken.count({
        where: { identifier: { endsWith: user.id } },
      })
    ).toBe(0);
    expect(state.removed.mock.calls.map((x) => x[0])).toEqual([
      'avatars/avatar_' + user.id + '_',
      'avatar_' + user.id + '_',
    ]);
  })
);

live('asks a passwordless account for its username', () =>
  sandbox(async (tx) => {
    const user = await person(tx, { passwordHash: null });
    state.user = user;
    state.removed.mockRejectedValue(new Error('offline'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await removeAccount(call('DELETE', { confirm: 'x' }))).status).toBe(
      400
    );
    // A storage outage must not keep the account alive.
    expect(
      (await removeAccount(call('DELETE', { confirm: user.username }))).status
    ).toBe(200);
    expect(await tx.user.count({ where: { id: user.id } })).toBe(0);
  })
);

live('counts one report per person and lets only moderators clear them', () =>
  sandbox(async (tx) => {
    const author = await person(tx);
    const reader = await person(tx);
    const { id } = await post(tx, author.id);
    const count = () =>
      tx.discussionReport.count({ where: { discussionId: id } });

    expect((await report(call('POST', { id, reason: 'spam' }))).status).toBe(
      401
    );
    state.user = author;
    expect((await report(call('POST', { id, reason: 'spam' }))).status).toBe(
      400
    );
    state.user = reader;
    expect((await report(call('POST', { id, reason: 'nope' }))).status).toBe(
      400
    );
    expect(
      (
        await report(
          call('POST', { id, reason: 'spam' }, 'https://evil.example')
        )
      ).status
    ).toBe(403);
    expect(
      (await report(call('POST', { id: hex(), reason: 'spam' }))).status
    ).toBe(404);
    for (const reason of ['spam', 'abuse'])
      expect((await report(call('POST', { id, reason }))).status).toBe(200);
    expect(await count()).toBe(1);

    expect((await dismiss(call('DELETE', { id }))).status).toBe(403);
    expect(await count()).toBe(1);
    state.user = { ...reader, role: 'MODERATOR' };
    expect((await dismiss(call('DELETE', { id }))).status).toBe(200);
    expect(await count()).toBe(0);
  })
);
