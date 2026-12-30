import type Artplayer from 'artplayer';
import Hls from 'hls.js';
import { afterEach, expect, it, vi } from 'vitest';
import { bindM3u8HlsInstanceHandler } from './hlsErrorHandler';
import type { ArtplayerHlsRuntimeContext } from './types';

function setup() {
  vi.useFakeTimers();
  const report = vi.fn();
  const hls = {
    on: vi.fn(),
    stopLoad: vi.fn(),
    startLoad: vi.fn(),
    loadSource: vi.fn(),
  };
  const art = { hls } as unknown as Artplayer;
  bindM3u8HlsInstanceHandler(
    { effectActive: () => true } as ArtplayerHlsRuntimeContext,
    report,
    {
      hlsRecoverNetworkTried: false,
      hlsMediaRecoveryStep: 0,
      hlsQualityDowngrades: 0,
      hlsRateLimitRecoveries: 0,
    }
  )(hls as unknown as Hls, art);
  const fail = (code: number, fatal = true, after?: string) =>
    hls.on.mock.calls[0][1](Hls.Events.ERROR, {
      type: Hls.ErrorTypes.NETWORK_ERROR,
      fatal,
      url: '/master.m3u8',
      details: code
        ? Hls.ErrorDetails.MANIFEST_LOAD_ERROR
        : Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT,
      response: { code },
      networkDetails: { getResponseHeader: () => after },
    });
  return { fail, report, hls, art };
}

afterEach(() => {
  vi.useRealTimers();
});

it.each([503, 0])('retries the manifest once on %i', (code) => {
  const { fail, report, hls } = setup();
  fail(code, false);
  expect(hls.loadSource).not.toHaveBeenCalled();
  fail(code);
  expect(hls.loadSource).toHaveBeenCalledWith('/master.m3u8');
  expect(report).not.toHaveBeenCalled();
  fail(code);
  expect(hls.loadSource).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledOnce();
});

it('backs off before requesting a rate-limited manifest', () => {
  const { fail, hls } = setup();
  fail(429);
  vi.advanceTimersByTime(2499);
  expect(hls.loadSource).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(hls.loadSource).toHaveBeenCalledWith('/master.m3u8');
});

it('ignores a pending retry after switching streams', () => {
  const { fail, hls, art } = setup();
  fail(429);
  Object.assign(art, { hls: {} });
  vi.runAllTimers();
  expect(hls.loadSource).not.toHaveBeenCalled();
  expect(hls.startLoad).not.toHaveBeenCalled();
});

it('reports permanent manifest errors immediately', () => {
  const { fail, report, hls } = setup();
  fail(403);
  expect(report).toHaveBeenCalledOnce();
  expect(hls.loadSource).not.toHaveBeenCalled();
});

it('honors Retry-After and coalesces overlapping 429 failures', () => {
  const { fail, hls, report } = setup();
  fail(429, false, '7');
  fail(429, true, '7');
  vi.advanceTimersByTime(6999);
  expect(hls.stopLoad).toHaveBeenCalledOnce();
  expect(hls.loadSource).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(hls.loadSource).toHaveBeenCalledOnce();
  fail(429);
  expect(report).toHaveBeenCalledOnce();
});
