import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/auth';
import { privateNames } from '@/features/auth/lib/way-schema';
import { sameOrigin, limitedVisitor } from '@/server/auth/limit';
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith('/api/')) {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !sameOrigin(req))
      return new Response(null, { status: 403 });
    if (pathname.includes('change-password') && limitedVisitor(req, 'change', 8))
      return new Response(null, { status: 429 });
    return NextResponse.next();
  }
  const segment = pathname.split('/')[2];
  if (segment && !privateNames.includes(segment)) return NextResponse.next();
  if (process.env.AUTH_SECRET && (await auth())?.user?.id)
    return NextResponse.next();
  const url = new URL('/auth/login', req.url);
  url.searchParams.set('next', pathname + search);
  return NextResponse.redirect(url);
}
export const config = {
  matcher: [
    '/profile/:path*',
    '/notifications',
    '/api/notifications',
    '/api/library',
    '/api/user/:path*',
    '/api/favorites',
    '/api/discussion/:path*',
    '/api/progress',
    '/api/anilist/graphql',
  ],
};
