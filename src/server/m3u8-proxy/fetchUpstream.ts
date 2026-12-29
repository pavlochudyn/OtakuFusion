import { isTargetUrlAllowed } from './targetUrlPolicy';
import type { NextRequest } from 'next/server';

import {
  dropOriginHeader,
  mergeUpstreamHeaders,
  parseForwardHeaders,
  withRangeHeader,
} from './upstreamHeaders';

const UPSTREAM_FETCH_TIMEOUT_MS = 28_000;

export function buildForwardHeaders(
  req: NextRequest,
  fetchUrl: string,
  headersJson: string
): Record<string, string> {
  return withRangeHeader(
    req,
    fetchUrl,
    mergeUpstreamHeaders(parseForwardHeaders(headersJson))
  );
}

export async function fetchUpstream(
  fetchUrl: string,
  forwardHeaders: Record<string, string>
): Promise<Response> {
  const signal = AbortSignal.timeout(UPSTREAM_FETCH_TIMEOUT_MS);
  let target = fetchUrl;
  for (let hop = 0; hop <= 4; hop++) {
    if (!isTargetUrlAllowed(target))
      throw new Error('Rejected media destination');
    const response = await fetch(target, {
      redirect: 'manual',
      headers: dropOriginHeader(forwardHeaders),
      signal,
    });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location) throw new Error('Missing media destination');
    const next = new URL(location, target);
    if (target.startsWith('https:') && next.protocol !== 'https:')
      throw new Error('Insecure media redirect');
    target = next.href;
  }
  throw new Error('Too many media redirects');
}
