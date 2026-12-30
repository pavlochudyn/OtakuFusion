/** The media proxy fetches any address, so it only runs for a private local copy. */
export function mediaProxyEnabled() {
  if (process.env.VERCEL) return false;
  try {
    const { hostname } = new URL(process.env.AUTH_URL || '');
    return ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  } catch {
    return false;
  }
}
