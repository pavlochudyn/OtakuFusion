import {
  resolveWatchStream,
  type WatchResolveParams,
  type WatchResolveResponse,
} from '../../lib/resolve-watch-stream';

type Entry = {
  key: string;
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
  }
  function clear() {
    stopBatch();
    entries.forEach((entry) => remove(entry));
  }
  function prepare(params: WatchResolveParams) {
    const key = JSON.stringify(params);
    const cached = entries.get(key);
    if (cached) {
      entries.delete(key);
      entries.set(key, cached);
      return cached.result;
    }
    const oldest = entries.values().next().value;
    if (oldest && entries.size >= capacity) remove(oldest);
    const controller = new AbortController();
    const result = load(params, controller.signal)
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
        notify();
      }
    });
    return result;
  }
  function prepareBatch(params: WatchResolveParams[]) {
    const id = ++batch;
    const queue = params.slice(0, capacity);
    async function worker() {
      while (id === batch && queue.length) {
        const next = queue.shift();
        if (next) await prepare(next);
      }
    }
    return Promise.all([worker(), worker(), worker()]);
  }
  async function resolve(params: WatchResolveParams, signal: AbortSignal) {
    stopBatch();
    const current = entries.get(JSON.stringify(params));
    if (!current) {
      clear();
      return load(params, signal);
    }
    remove(current, false);
    const cancel = () => current.controller.abort();
    signal.addEventListener('abort', cancel, { once: true });
    try {
      if (signal.aborted) cancel();
      const data = await current.result;
      signal.throwIfAborted();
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
