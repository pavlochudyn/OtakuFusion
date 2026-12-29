import { scopeKey } from '@/features/watch/lib/progress-owner';
import { useSyncExternalStore } from 'react';
import {
  CONTINUE_WATCHING_STORAGE_KEY,
  parseContinueWatchingList,
} from '@/features/watch/lib/continue-watching-list';
const listeners = new Set<() => void>();
let positions = new Map<string, number>();
function refresh() {
  try {
    const list = parseContinueWatchingList(
      localStorage.getItem(scopeKey(CONTINUE_WATCHING_STORAGE_KEY))
    );
    positions = new Map(
      list.map((row) => [
        row.id,
        row.durationSeconds
          ? Math.min(
              100,
              Math.max(
                0,
                (100 * (row.positionSeconds ?? 0)) / row.durationSeconds
              )
            )
          : 0,
      ])
    );
  } catch {
    positions.clear();
  }
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  if (!listeners.size) {
    refresh();
    window.addEventListener('continueWatchingUpdated', refresh);
    window.addEventListener('storage', refresh);
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) {
      window.removeEventListener('continueWatchingUpdated', refresh);
      window.removeEventListener('storage', refresh);
    }
  };
}
export function useCardProgress(id: string) {
  return useSyncExternalStore(
    subscribe,
    () => positions.get(id) ?? 0,
    () => 0
  );
}
