import {
  resolveWatchStream,
  type WatchResolveParams,
  type WatchResolveResponse,
} from '../../lib/resolve-watch-stream';

type Entry = {
  key: string;
  consumed?: boolean;
  state: 'pending' | 'ready' | 'failed';
  controller: AbortController;
  result: Promise<WatchResolveResponse | null>;
  expiry: ReturnType<typeof setTimeout>;
};

// A small per-player cache. Never persist signed URLs or fetch video segments.
export function createAudioPreparation(
  load = resolveWatchStream,
  ttl = 30000,
  capacity = 1
) {
  const entries = new Map<string, Entry>();
  // Multi-track menus retain verdicts for the episode, never expired URLs.
  const verdicts = new Map<string, 'ready' | 'failed'>();
  const listeners = new Set<() => void>();
  let version = 0;
  function notify() {
    version++;
    listeners.forEach((fn) => fn());
  }
  function remove(entry: Entry, abort = true) {
    if (entries.get(entry.key) !== entry) return;
    entries.delete(entry.key);
    clearTimeout(entry.expiry);
    if (abort) entry.controller.abort();
    notify();
  }
  let batch = 0;
  function stopBatch() {
    batch++;
    queued.clear();
    workers = 0;
  }
  function clear() {
    stopBatch();
    verdicts.clear();
    entries.forEach((entry) => remove(entry));
  }
  function prepare(params: WatchResolveParams) {
    const key = JSON.stringify(params);
    const cached = entries.get(key);
    if (cached) {
      cached.consumed = false;
      entries.delete(key);
      entries.set(key, cached);
      return cached.result;
    }
    const oldest = entries.values().next().value;
    if (oldest && entries.size >= capacity) remove(oldest);
    const controller = new AbortController();
    const result = load(params, controller.signal, true)
      .then((data) =>
        data.stream?.url?.trim() &&
        !data.fallback?.applied &&
        (params.playbackAudio === 'uk' || data.stream.lang === params.lang)
          ? data
          : null
      )
      .catch(() => null);
    const entry: Entry = {
      key,
      controller,
      result,
      state: 'pending',
      expiry: setTimeout(() => remove(entry), ttl),
    };
    entries.set(key, entry);
    notify();
    void result.then((data) => {
      if (entries.get(key) === entry) {
        entry.state = data ? 'ready' : 'failed';
        if (capacity > 1) verdicts.set(key, entry.state);
        notify();
      }
    });
    return result;
  }
  const queued = new Map<string, WatchResolveParams>();
  let workers = 0;
  function prepareBatch(params: WatchResolveParams[]) {
    for (const p of params) {
      const key = JSON.stringify(p);
      if (!entries.has(key) && !verdicts.has(key)) queued.set(key, p);
    }
    const id = batch;
    async function worker() {
      workers++;
      try {
        while (id === batch && queued.size) {
          const next = queued.entries().next().value;
          if (!next) break;
          const [key, p] = next;
          queued.delete(key);
          if (!entries.has(key) && !verdicts.has(key)) await prepare(p);
        }
      } finally {
        if (id === batch) workers--;
      }
    }
    const tasks = [];
    while (workers < 3 && queued.size) tasks.push(worker());
    return Promise.all(tasks);
  }
  async function resolve(params: WatchResolveParams, signal: AbortSignal) {
    if (capacity === 1) stopBatch();
    const key = JSON.stringify(params);
    queued.delete(key);
    const current = entries.get(key);
    // A real retry must get a fresh link. Only an explicit menu choice reuses a played link.
    if (!current || current.consumed) {
      if (current) remove(current);
      if (capacity === 1) clear();
      const data = await load(params, signal);
      signal.throwIfAborted();
      if (
        capacity > 1 &&
        data.stream?.url?.trim() &&
        (params.playbackAudio === 'uk' ||
          (!data.fallback?.applied && data.stream.lang === params.lang))
      ) {
        verdicts.set(key, 'ready');
        if (entries.size < capacity && !entries.has(key)) {
          const saved: Entry = {
            key,
            consumed: true,
            state: 'ready',
            result: Promise.resolve(data),
            controller: new AbortController(),
            expiry: setTimeout(() => remove(saved), ttl),
          };
          entries.set(key, saved);
        }
        notify();
      }
      return data;
    }
    if (capacity > 1 && current.state === 'ready') current.consumed = true;
    else remove(current, false);
    const cancel = () => current.controller.abort();
    signal.addEventListener('abort', cancel, { once: true });
    try {
      if (signal.aborted) cancel();
      const data = await current.result;
      signal.throwIfAborted();
      if (capacity > 1 && data) {
        verdicts.set(key, 'ready');
        notify();
      }
      return data ?? load(params, signal);
    } finally {
      signal.removeEventListener('abort', cancel);
    }
  }
  return {
    prepare,
    prepareBatch,
    stopBatch,
    resolve,
    clear,
    matches: (params: WatchResolveParams) =>
      entries.has(JSON.stringify(params)),
    state: (params: WatchResolveParams) =>
      verdicts.get(JSON.stringify(params)) ??
      entries.get(JSON.stringify(params))?.state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    version: () => version,
  };
}
