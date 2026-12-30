const buckets = new Map<string, { n: number; end: number }>();
/** Client address, only from a proxy that overwrites X-Real-IP. Vercel always does. */
export function clientIp(req: Request) {
  return process.env.TRUST_PROXY_IP === '1' || process.env.VERCEL === '1'
    ? req.headers.get('x-real-ip')?.slice(0, 64) || null
    : null;
}
/** Per-visitor limit. Without a trusted address everyone shares a wider bucket. */
export function limitedVisitor(req: Request, kind: string, max: number) {
  return limited(req, kind, clientIp(req) ? max : max * 10);
}
export function limited(req: Request, kind: string, max: number) {
  const now = Date.now();
  const ip = clientIp(req);
  const key = kind + ':' + (ip || 'shared');
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.end <= now) buckets.delete(k);
  }
  if (!buckets.has(key) && buckets.size > 5000) return true;
  let b = buckets.get(key);
  if (!b || b.end <= now) {
    b = { n: 0, end: now + 60000 };
    buckets.set(key, b);
  }
  return ++b.n > max;
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  return !!origin && origin === new URL(process.env.AUTH_URL || req.url).origin;
}
