import { handlers } from '@/auth';
import { clientIp, limitedVisitor } from '@/server/auth/limit';
import { overSharedLimit } from '@/server/auth/shared-limit';
import type { NextRequest } from 'next/server';
async function tooManyLogins(req: NextRequest) {
  const form = await req
    .clone()
    .formData()
    .catch(() => null);
  const identifier = String(form?.get('identifier') ?? '')
    .trim()
    .toLowerCase();
  return (
    !!identifier &&
    overSharedLimit('login', identifier + '|' + (clientIp(req) ?? ''), 10)
  );
}
async function handle(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (
    req.method === 'POST' &&
    Number(req.headers.get('content-length')) > 16384
  )
    return new Response(null, { status: 413 });
  const google = !!(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
  const anilist = !!(
    process.env.ANILIST_CLIENT_ID?.trim() &&
    process.env.ANILIST_CLIENT_SECRET?.trim()
  );
  if (req.method === 'GET' && path.endsWith('/providers')) {
    const response = await handlers.GET(req);
    if (!response.ok) return response;
    const providers = await response.json();
    if (!google) delete providers.google;
    if (!anilist) delete providers.anilist;
    return Response.json(providers, {
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  if (
    (path.endsWith('/signin/google') && !google) ||
    (path.endsWith('/signin/anilist') && !anilist)
  ) {
    const url = new URL(
      '/auth/login?error=ProviderUnavailable',
      process.env.AUTH_URL || req.url
    );
    return req.headers.has('X-Auth-Return-Redirect')
      ? Response.json({ url: url.href })
      : Response.redirect(url, 303);
  }
  const sensitive = path.includes('/callback/') || path.includes('/signin');
  if (
    limitedVisitor(
      req,
      sensitive ? 'signin' : 'session',
      sensitive ? 20 : 240
    ) ||
    (req.method === 'POST' &&
      path.endsWith('/callback/credentials') &&
      (await tooManyLogins(req)))
  )
    return Response.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  return req.method === 'GET' ? handlers.GET(req) : handlers.POST(req);
}
export { handle as GET, handle as POST };
