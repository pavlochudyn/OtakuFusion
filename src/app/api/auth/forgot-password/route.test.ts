import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { POST } from './route';

const mocks = vi.hoisted(() => ({
  later: [] as (() => Promise<void>)[],
  link: vi.fn(),
  send: vi.fn(),
  over: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('next/server', () => ({
  after: (work: () => Promise<void>) => mocks.later.push(work),
}));
vi.mock('@/server/auth/password-reset', () => ({
  createResetLink: mocks.link,
}));
vi.mock('@/server/auth/shared-limit', () => ({ overSharedLimit: mocks.over }));
vi.mock('@/lib/mailer', () => ({ sendPasswordResetEmail: mocks.send }));

const origin = 'http://localhost:3001';
const ask = (email: string, from = origin) =>
  POST(
    new Request(origin + '/api/auth/forgot-password', {
      method: 'POST',
      headers: { origin: from },
      body: JSON.stringify({ email, lang: 'uk' }),
    })
  );
const flush = async () => {
  for (const work of mocks.later.splice(0)) await work();
};
beforeEach(() => {
  vi.stubEnv('AUTH_URL', origin);
  vi.stubEnv('EMAIL_VERIFICATION', 'on');
  for (const key of ['HOST', 'USER', 'PASS']) vi.stubEnv('SMTP_' + key, 'x');
  mocks.over.mockResolvedValue(false);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  mocks.later.length = 0;
});

it('gives the same answer for known and unknown emails', async () => {
  mocks.link.mockResolvedValueOnce('https://link').mockResolvedValueOnce(null);
  const known = await ask('Known@Example.com');
  const unknown = await ask('unknown@example.com');
  expect([known.status, await known.text()]).toEqual([
    unknown.status,
    await unknown.text(),
  ]);
  // The lookup happens after the answer, so timing gives nothing away.
  expect(mocks.link).not.toHaveBeenCalled();
  await flush();
  expect(mocks.send.mock.calls).toEqual([
    ['known@example.com', 'https://link', 'uk'],
  ]);
});
it('sends at most one email a minute to an address', async () => {
  mocks.over.mockResolvedValue(true);
  expect((await ask('known@example.com')).status).toBe(200);
  await flush();
  expect(mocks.send).not.toHaveBeenCalled();
});
it('refuses other sites, bad emails and a missing mailbox', async () => {
  expect((await ask('a@example.com', 'https://evil.example')).status).toBe(403);
  expect((await ask('nope')).status).toBe(400);
  vi.stubEnv('EMAIL_VERIFICATION', 'off');
  expect((await ask('a@example.com')).status).toBe(503);
});
