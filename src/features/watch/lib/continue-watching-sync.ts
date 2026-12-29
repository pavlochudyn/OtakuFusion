import type { ContinueWatchingEntry as Entry } from '@/shared/types/ContinueWatchingEntry';
import type { WatchActivityEntry } from '@/features/profile/lib/watch-activity-log';
import { continueWatchingEpisodeParam as episode } from './continue-watching-display';
import { writeContinueWatchingList } from './continue-watching-list';
import { scopeKey, currentOwner, switchOwner } from './progress-owner';

let revision = 0;
const dirty = new Set<string>();
let lastWarning = 0;
let writes = Promise.resolve();
function send(data: unknown) {
  const owner = currentOwner();
  if (!owner) return;
  revision++;
  writes = writes
    .then(async () => {
      if (owner !== currentOwner()) return;
      const response = await fetch('/api/progress', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'x-way-owner': owner },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw Error('Progress sync failed');
      if ((data as { type: string }).type === 'complete')
        window.dispatchEvent(new Event('way-list-change'));
    })
    .catch(() => {
      dirty.add(owner);
      if (owner === currentOwner() && Date.now() - lastWarning > 60000) {
        lastWarning = Date.now();
        window.dispatchEvent(new Event('waySyncFailed'));
      }
    });
}
function episodes(): Entry[] {
  try {
    return JSON.parse(localStorage.getItem(scopeKey('episodes')) || '[]');
  } catch {
    return [];
  }
}
export function savedEpisode(id: string, key: string) {
  return episodes().find((row) => row.id === id && episode(row) === key);
}
export function scheduleContinueWatchingServerUpsert(
  entry: Entry,
  seconds = 0
) {
  send({ type: 'progress', entry, seconds });
  if (seconds)
    localStorage.setItem(
      scopeKey('seconds'),
      String(Number(localStorage.getItem(scopeKey('seconds')) ?? 0) + seconds)
    );
  const other = episodes().filter(
    (row) => row.id !== entry.id || episode(row) !== episode(entry)
  );
  localStorage.setItem(
    scopeKey('episodes'),
    JSON.stringify([entry, ...other].slice(0, 600))
  );
}
export function scheduleContinueWatchingServerDelete(animeId: string) {
  send({ type: 'remove', animeId });
}
export function syncCompletion(activity: WatchActivityEntry) {
  send({ type: 'complete', activity });
}
export async function hydrateContinueWatchingFromServer() {
  const owner = currentOwner();
  if (!owner) return;
  const start = revision;
  try {
    await writes;
    if (dirty.has(owner)) return;
    const res = await fetch('/api/progress', {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return;
    const data: {
      owner: string;
      entries: Entry[];
      seconds: number;
      rows: { entry: Entry | null; completion: WatchActivityEntry | null }[];
    } = await res.json();
    if (start !== revision || owner !== currentOwner() || data.owner !== owner)
      return;
    const activity = data.rows.flatMap((row) =>
      row.completion ? [row.completion] : []
    );
    const watched = new Map<string, Record<string, boolean>>();
    for (const item of activity) {
      const group = watched.get(item.animeId) ?? Object.create(null);
      group[item.episodeId] = true;
      watched.set(item.animeId, group);
    }
    for (const [id, group] of watched)
      localStorage.setItem(scopeKey('watched-' + id), JSON.stringify(group));
    localStorage.setItem(
      scopeKey('episodes'),
      JSON.stringify(data.rows.flatMap((row) => (row.entry ? [row.entry] : [])))
    );
    localStorage.setItem(
      scopeKey('watchActivityLog'),
      JSON.stringify(activity)
    );
    localStorage.setItem(scopeKey('seconds'), String(data.seconds));
    const subtitle = data.entries.find((item) => item.subtitle)?.subtitle;
    if (subtitle)
      localStorage.setItem(scopeKey('otakufusion:player:subtitle'), subtitle);
    writeContinueWatchingList(data.entries);
    window.dispatchEvent(new Event('watchActivityUpdated'));
  } catch {
    /* Keep the current account cache when offline. */
  }
}
export async function selectProgressOwner(id: string | null) {
  revision++;
  switchOwner(id);
  await hydrateContinueWatchingFromServer();
}
export function bindContinueWatchingSyncLifecycle() {
  const refresh = () => {
    if (document.visibilityState === 'visible')
      void hydrateContinueWatchingFromServer();
  };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);
  return () => {
    document.removeEventListener('visibilitychange', refresh);
    window.removeEventListener('online', refresh);
  };
}
