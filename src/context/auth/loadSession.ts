import type { AuthUser } from './authTypes';

const QUICK_RETRIES = [400, 1200];
const SLOW_RETRY = 15_000;

/**
 * Asks who is signed in. A failed request says nothing about the session, so it
 * is repeated. After two quick retries the page opens for a guest while slower
 * retries go on.
 */
export function loadSession({
  load,
  onUser,
  onUnknown,
}: {
  load: () => Promise<AuthUser | null>;
  onUser: (user: AuthUser | null) => void;
  onUnknown: () => void;
}) {
  let stopped = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function run() {
    let user: AuthUser | null;
    try {
      user = await load();
    } catch {
      if (stopped) return;
      if (failures === QUICK_RETRIES.length) onUnknown();
      timer = setTimeout(run, QUICK_RETRIES[failures++] ?? SLOW_RETRY);
      return;
    }
    if (!stopped) onUser(user);
  }
  void run();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
