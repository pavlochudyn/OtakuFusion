export function hostnameLooksSafe(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.+$/, '');
  if (
    !h.includes('.') ||
    h.includes(':') ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  )
    return false;
  if (h === 'localhost' || h.endsWith('.localhost')) return false;

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\./.exec(h);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19))
    )
      return false;
    if (a === 10) return false;
    if (a === 127) return false;
    if (a === 0) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
  }
  return true;
}

export function isTargetUrlAllowed(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    return (
      !u.username && !u.password && !u.port && hostnameLooksSafe(u.hostname)
    );
  } catch {
    return false;
  }
}
