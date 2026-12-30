import { NextRequest, NextResponse } from 'next/server';
import { clientIp, limited, limitedVisitor } from '@/server/auth/limit';
import { overSharedLimit } from '@/server/auth/shared-limit';

const ANILIST_GRAPHQL_URL = 'https://graphql.anilist.co';
const MAX_BODY_BYTES = 20_000;
/** AniList allows about 90 requests a minute for the whole server. Keep some for our own pages. */
const PER_VISITOR = 30;
const TOTAL = 60;

async function overLimit(req: Request) {
  const ip = clientIp(req);
  if (
    limitedVisitor(req, 'anilist', PER_VISITOR) ||
    limited(new Request(req.url), 'anilist-total', TOTAL)
  )
    return true;
  return (
    (!!ip && (await overSharedLimit('anilist', ip, PER_VISITOR))) ||
    overSharedLimit('anilist-total', 'all', TOTAL)
  );
}

/**
 * AniList GraphQL proxy for client: browser `fetch` to graphql.anilist.co is blocked by CORS.
 * Server calls go directly via `anilist.ts` without this route.
 */
export async function POST(req: NextRequest) {
  const len = req.headers.get('content-length');
  if (len != null && Number(len) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'payload_too_large' }, { status: 413 });
  }

  if (await overLimit(req)) {
    return NextResponse.json(
      { error: 'too_many_requests' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }

  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'payload_too_large' }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }

  const rec = body as Record<string, unknown>;
  const query = rec.query;
  const variables = rec.variables;

  if (typeof query !== 'string' || !query.trim()) {
    return NextResponse.json({ error: 'query_required' }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(ANILIST_GRAPHQL_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'AniVey/1.0 (Next.js AniList proxy)',
      },
      body: JSON.stringify({
        query,
        variables:
          variables != null && typeof variables === 'object' && !Array.isArray(variables)
            ? variables
            : undefined,
      }),
    });
  } catch (err) {
    console.error('[anilist/graphql] upstream fetch failed:', err);
    return NextResponse.json({ error: 'upstream_fetch_failed' }, { status: 502 });
  }

  const text = await upstream.text();
  const contentType =
    upstream.headers.get('content-type')?.split(';')[0]?.trim() || 'application/json';

  return new NextResponse(text, {
    status: upstream.status,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'private, no-store',
    },
  });
}
