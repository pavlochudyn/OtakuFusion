// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';
import { bindUpscaling } from './bindUpscaling';
import { upscale } from './upscale';
vi.mock('@/i18n/t', () => ({ tStatic: (key: string) => key }));
vi.mock('./upscale', () => ({ upscale: vi.fn() }));
it('falls back once without touching playback or retrying a slow GPU', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('navigator', { gpu: {} });
  const layer = document.createElement('div');
  layer.innerHTML =
    '<video></video><small data-upscale-note></small><button data-compare hidden></button>';
  const video = layer.querySelector('video')!;
  const pause = vi.spyOn(video, 'pause');
  Object.defineProperties(video, {
    videoWidth: { value: 1280 },
    videoHeight: { value: 720 },
    readyState: { value: 4 },
    requestVideoFrameCallback: { value: vi.fn() },
  });
  const destroy = bindUpscaling(video, layer);
  try {
    await vi.advanceTimersByTimeAsync(300);
    await vi.dynamicImportSettled();
    const [, signal, ready, fail] = vi.mocked(upscale).mock.calls[0];
    ready({ width: 2560, height: 1440 });
    expect(layer.textContent).toContain('720p → 2560 × 1440');
    expect(layer.innerHTML).not.toMatch(/Anime4K|Max/);
    fail(true);
    expect(signal.aborted).toBe(true);
    expect(layer.textContent).toContain('player.upscaleSlow');
    expect(layer.querySelector('button')!.hidden).toBe(true);
    for (const name of ['playing', 'canplay', 'resize'])
      video.dispatchEvent(new Event(name));
    await vi.advanceTimersByTimeAsync(1000);
    expect(upscale).toHaveBeenCalledTimes(1);
    expect(pause).not.toHaveBeenCalled();
  } finally {
    destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
