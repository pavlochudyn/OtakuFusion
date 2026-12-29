import { afterEach, expect, it, vi } from 'vitest';
import { fetchUpstream } from './fetchUpstream';
import { parseForwardHeaders } from './upstreamHeaders';
import { isTargetUrlAllowed } from './targetUrlPolicy';
afterEach(() => {
  vi.unstubAllGlobals();
});
it.each([
  'localhost.',
  '[::1]',
  '192.168.1.1',
  'host.internal',
  'user@media.example',
  'media.example:8080',
])('rejects restricted target %s', (host) => {
  expect(isTargetUrlAllowed('https://' + host)).toBe(false);
});
it('limits headers to media metadata', () => {
  expect(
    parseForwardHeaders(
      JSON.stringify({
        Cookie: 'secret',
        Authorization: 'secret',
        Host: 'other',
        Referer: 'https://media.example/',
      })
    )
  ).toEqual({ Referer: 'https://media.example/' });
});
it('checks redirects before following', async () => {
  const request = vi
    .fn()
    .mockResolvedValue(Response.redirect('https://localhost/'));
  vi.stubGlobal('fetch', request);
  await expect(fetchUpstream('https://media.example/a', {})).rejects.toThrow();
  expect(request).toHaveBeenCalledOnce();
});
it('resolves relative redirects', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(null, { status: 302, headers: { location: '/b' } })
    )
    .mockResolvedValueOnce(new Response('ok'));
  vi.stubGlobal('fetch', request);
  expect(
    await (await fetchUpstream('https://media.example/a', {})).text()
  ).toBe('ok');
  expect(request.mock.calls[1][0]).toBe('https://media.example/b');
});
