import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadSession } from './loadSession';
import type { AuthUser } from './authTypes';

const user = { id: 'a' } as AuthUser;
const setup = (load: () => Promise<AuthUser | null>) => {
  const onUser = vi.fn(),
    onUnknown = vi.fn();
  return { onUser, onUnknown, stop: loadSession({ load, onUser, onUnknown }) };
};
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('does not treat one failed request as signed out', async () => {
  const load = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(user);
  const { onUser, onUnknown } = setup(load);
  await vi.advanceTimersByTimeAsync(400);
  expect(onUser.mock.calls).toEqual([[user]]);
  expect(onUnknown).not.toHaveBeenCalled();
});

it('opens the page after quick retries and restores the session later', async () => {
  const load = vi.fn().mockRejectedValue(Error());
  const { onUser, onUnknown } = setup(load);
  await vi.advanceTimersByTimeAsync(1600);
  expect(onUnknown).toHaveBeenCalledTimes(1);
  expect(onUser).not.toHaveBeenCalled();
  load.mockResolvedValue(user);
  await vi.advanceTimersByTimeAsync(15_000);
  expect(onUser.mock.calls).toEqual([[user]]);
  expect(onUnknown).toHaveBeenCalledTimes(1);
});

it('reports a guest at once and ignores answers after a manual sign-in', async () => {
  const guest = setup(async () => null);
  await vi.advanceTimersByTimeAsync(0);
  expect(guest.onUser.mock.calls).toEqual([[null]]);

  let answer = (_: AuthUser | null) => {};
  const late = setup(() => new Promise((resolve) => (answer = resolve)));
  late.stop();
  answer(null);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(late.onUser).not.toHaveBeenCalled();
});
