import { currentOwner, scopeKey } from './progress-owner';
type Job = { id: string; body: string; time: number };
const memory = new Map<string, Job>();
let lastWarning = 0;
let delay = 1500;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | undefined;
let lastTime = 0;
function warn() {
  if (Date.now() - lastWarning < 60000) return;
  lastWarning = Date.now();
  window.dispatchEvent(new Event('waySyncFailed'));
}
function jobs() {
  const prefix = scopeKey('outbox:');
  const all = new Map<string, Job>();
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const job = JSON.parse(raw);
        if (
          key !== prefix + job.id ||
          typeof job.body !== 'string' ||
          !Number.isFinite(job.time)
        )
          throw Error();
        all.set(key, job);
      } catch {
        warn();
      }
    }
  } catch {
    warn();
  }
  for (const [key, job] of memory)
    if (key.startsWith(prefix)) all.set(key, job);
  return [...all].sort((a, b) => a[1].time - b[1].time);
}
export function hasPending() {
  return jobs().length > 0;
}
export function queueProgress(data: unknown) {
  const id = Date.now() + ':' + crypto.randomUUID();
  const job = {
    id,
    body: JSON.stringify(data),
    time: (lastTime = Math.max(lastTime + 1, Date.now() * 1000)),
  };
  const key = scopeKey('outbox:' + id);
  try {
    localStorage.setItem(key, JSON.stringify(job));
  } catch {
    memory.set(key, job);
    warn();
  }
  if (!timer) void flushProgress();
}
async function drain() {
  const owner = currentOwner();
  if (!owner) return;
  try {
    for (const [key, job] of jobs()) {
      if (owner !== currentOwner()) return;
      const response = await fetch('/api/progress', {
        method: 'POST',
        keepalive: true,
        signal: AbortSignal.timeout(15000),
        headers: {
          'Content-Type': 'application/json',
          'x-way-owner': owner,
          'x-way-event': job.id,
        },
        body: job.body,
      });
      if (!response.ok && response.status !== 400 && response.status !== 410)
        throw Error();
      if (!response.ok) warn();
      if (!memory.has(key)) localStorage.removeItem(key);
      memory.delete(key);
      if (
        owner === currentOwner() &&
        response.ok &&
        JSON.parse(job.body).type === 'complete'
      )
        window.dispatchEvent(new Event('way-list-change'));
    }
    delay = 1500;
  } catch {
    if (owner === currentOwner()) {
      warn();
      timer = setTimeout(() => {
        timer = undefined;
        void flushProgress();
      }, delay);
      delay = Math.min(60000, delay * 2);
    }
  }
}
export function flushProgress(): Promise<void> {
  if (running) return running;
  clearTimeout(timer);
  timer = undefined;
  running = drain().finally(() => {
    running = undefined;
    if (!timer && currentOwner() && hasPending()) void flushProgress();
  });
  return running;
}
