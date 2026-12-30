import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './route';

const over = vi.hoisted(() => vi.fn());
vi.mock('@/server/auth/shared-limit', () => ({ overSharedLimit: over }));
const ask = (ip: string, query = '{ Media(id: 1) { id } }') =>
  POST(
    new NextRequest('http://localhost/api/anilist/graphql', {
      method: 'POST',
      headers: { 'x-real-ip': ip },
      body: JSON.stringify({ query }),
    })
  );
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('stops one visitor, then protects the quota of the whole server', async () => {
  vi.stubEnv('VERCEL', '1');
  over.mockResolvedValue(false);
  const upstream = vi.fn(async () => Response.json({ data: {} }));
  vi.stubGlobal('fetch', upstream);
  const statuses = [];
  for (let i = 0; i < 31; i++) statuses.push((await ask('1.1.1.1')).status);
  expect(statuses.filter((x) => x === 200)).toHaveLength(30);
  expect(statuses.at(-1)).toBe(429);
  expect((await ask('2.2.2.2')).status).toBe(200);

  over.mockImplementation(async (kind: string) => kind === 'anilist-total');
  const blocked = await ask('3.3.3.3');
  expect(blocked.status).toBe(429);
  expect(blocked.headers.get('retry-after')).toBe('60');
  over.mockResolvedValue(false);
  expect((await ask('4.4.4.4', 'x'.repeat(20001))).status).toBe(413);
  expect(upstream).toHaveBeenCalledTimes(31);
});
