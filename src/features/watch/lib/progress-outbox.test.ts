// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';
import { switchOwner } from './progress-owner';
import { queueProgress, flushProgress, hasPending } from './progress-outbox';
it('replays a failed write with the same id only for its owner', async () => {
  vi.useFakeTimers();
  const send = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', send);
  try {
    switchOwner('a');
    queueProgress({ type: 'remove', animeId: '5' });
    await flushProgress();
    expect(hasPending()).toBe(true);
    switchOwner('b');
    await flushProgress();
    expect(send).toHaveBeenCalledTimes(1);
    switchOwner('a');
    await flushProgress();
    expect(send.mock.calls[1][1].headers).toEqual(
      send.mock.calls[0][1].headers
    );
    expect(send.mock.calls[1][1].headers['x-way-event']).toBeTruthy();
    expect(hasPending()).toBe(false);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
    switchOwner(null);
  }
});
