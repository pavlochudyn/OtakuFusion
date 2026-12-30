import { afterEach, expect, it, vi } from 'vitest';
import { clientIp, limitedVisitor } from './limit';

const from = (ip: string) =>
  new Request('http://localhost/', { headers: { 'x-real-ip': ip } });
const hits = (ip: string, kind: string, n: number) =>
  Array.from({ length: n }, () => limitedVisitor(from(ip), kind, 2)).filter(
    Boolean
  ).length;
afterEach(() => vi.unstubAllEnvs());

it('ignores an address that no trusted proxy has set', () => {
  vi.stubEnv('TRUST_PROXY_IP', '0');
  vi.stubEnv('VERCEL', '');
  expect(clientIp(from('1.1.1.1'))).toBeNull();
  // Everyone shares one bucket that is ten times wider.
  expect(hits('1.1.1.1', 'shared-test', 20)).toBe(0);
  expect(hits('2.2.2.2', 'shared-test', 1)).toBe(1);
});

it('does not let one visitor exhaust the limit of another', () => {
  vi.stubEnv('VERCEL', '1');
  expect(hits('1.1.1.1', 'visitor-test', 5)).toBe(3);
  expect(hits('2.2.2.2', 'visitor-test', 2)).toBe(0);
});
