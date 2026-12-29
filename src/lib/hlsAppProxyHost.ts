/** Hosts the edge relay cannot fetch. Playback stays on the app `/api/m3u8-proxy`. */
const HLS_APP_PROXY_HOST_SUFFIXES = ['ashdi.vip'] as const;

function hostMatchesSuffix(hostname: string, suffix: string): boolean {
  const host = hostname.toLowerCase();
  const suf = suffix.toLowerCase();
  if (!suf) return false;
  if (host === suf) return true;
  return host.endsWith(`.${suf}`);
}

/** Ukrainian Ashdi blocks the Cloudflare relay. The app proxy can still read it. */
export function shouldProxyOnAppOrigin(streamUrl: string): boolean {
  const raw = streamUrl.trim();
  if (!raw || !/^https?:\/\//i.test(raw)) return false;
  try {
    const host = new URL(raw).hostname;
    return HLS_APP_PROXY_HOST_SUFFIXES.some((suffix) => hostMatchesSuffix(host, suffix));
  } catch {
    return false;
  }
}
