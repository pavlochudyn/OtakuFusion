import type { NextRequest } from 'next/server';

import {
  buildForwardHeaders,
  fetchUpstream,
} from '@/server/m3u8-proxy/fetchUpstream';
import {
  bufferedResponse,
  passthroughResponse,
  shouldStreamPassthrough,
  tryRewritePlaylistResponse,
  upstreamFetchUrl,
} from '@/server/m3u8-proxy/m3u8Rewrite';
import { mediaProxyEnabled } from '@/server/m3u8-proxy/access';
import { isTargetUrlAllowed } from '@/server/m3u8-proxy/targetUrlPolicy';

/** Local proxy for HLS (.m3u8 + segments) — no dependency on external services like m3u8proxy.fly.dev. */
export const runtime = 'nodejs';

async function proxyMedia(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get('url');
  if (!urlParam) {
    return Response.json({ error: 'Missing url query.' }, { status: 400 });
  }

  const targetUrl = urlParam.trim();
  const fetchUrl = upstreamFetchUrl(targetUrl);

  if (!isTargetUrlAllowed(targetUrl) || !isTargetUrlAllowed(fetchUrl)) {
    return Response.json({ error: 'Target URL not allowed.' }, { status: 400 });
  }

  const headersJson = req.nextUrl.searchParams.get('headers') ?? '{}';
  const forwardHeaders = buildForwardHeaders(req, fetchUrl, headersJson);

  const upstreamResponse = await fetchUpstream(fetchUrl, forwardHeaders);
  const finalUrl = upstreamResponse.url || fetchUrl;
  const contentTypeRaw =
    upstreamResponse.headers.get('content-type') ?? 'application/octet-stream';

  const contentLength = upstreamResponse.headers.get('content-length');
  const parsedLen = contentLength ? Number(contentLength) : NaN;

  if (
    shouldStreamPassthrough(
      fetchUrl,
      contentTypeRaw,
      parsedLen,
      upstreamResponse.ok,
      Boolean(upstreamResponse.body)
    )
  ) {
    return passthroughResponse(upstreamResponse, contentTypeRaw);
  }

  const buf = await upstreamResponse.arrayBuffer();

  if (!upstreamResponse.ok) {
    const headers = new Headers({
      'Content-Type': contentTypeRaw,
      'Cache-Control': 'no-store',
    });
    const retryAfter = upstreamResponse.headers.get('retry-after');
    if (retryAfter) headers.set('Retry-After', retryAfter);
    return new Response(buf, {
      status: upstreamResponse.status,
      headers,
    });
  }

  const rewritten = tryRewritePlaylistResponse(
    req,
    buf,
    fetchUrl,
    finalUrl,
    headersJson
  );
  if (rewritten) return rewritten;

  return bufferedResponse(buf, upstreamResponse, contentTypeRaw);
}

export async function GET(req: NextRequest) {
  if (!mediaProxyEnabled())
    return Response.json({ error: 'not_found' }, { status: 404 });
  try {
    const result = await proxyMedia(req);
    const headers = new Headers(result.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
    return new Response(result.body, { headers, status: result.status });
  } catch {
    return Response.json(
      { error: 'upstream_unavailable' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
