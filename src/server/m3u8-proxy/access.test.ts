import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/m3u8-proxy/route';
import { mediaProxyEnabled } from './access';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each([
  ['http://localhost:3001', '', true],
  ['http://127.0.0.1:3001', '', true],
  ['https://aniway.example', '', false],
  ['http://localhost.example.com', '', false],
  ['', '', false],
  ['http://localhost:3001', '1', false],
])('AUTH_URL=%s VERCEL=%s gives %s', (url, vercel, expected) => {
  vi.stubEnv('AUTH_URL', url);
  vi.stubEnv('VERCEL', vercel);
  expect(mediaProxyEnabled()).toBe(expected);
});

it('never contacts an upstream on a public site, whatever Host is sent', async () => {
  vi.stubEnv('AUTH_URL', 'https://aniway.example');
  const upstream = vi.fn();
  vi.stubGlobal('fetch', upstream);
  const res = await GET(
    new NextRequest(
      'http://localhost/api/m3u8-proxy?url=https%3A%2F%2Fexample.com%2Fa.m3u8',
      { headers: { host: 'localhost' } }
    )
  );
  expect(res.status).toBe(404);
  expect(upstream).not.toHaveBeenCalled();
});
