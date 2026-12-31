import { z } from 'zod';
import { ApiError } from '@/lib/errors/ApiError';
import {
  filterAniListMediaArray,
  assertAnimeMediaAllowed,
} from '@/lib/anime-content-policy';
import { media, mediaId, searchQuery } from '@/server/anivey/contracts';
import type { AniListPageParams, AniListMedia } from '@/lib/anilist/types';
const time = z.number().int();
const word = z.string().nullish();
const title = media.extend({
  degraded: z.boolean().optional(),
  trailer: z.object({ id: word, site: word, thumbnail: word }).nullish(),
  characters: z
    .object({
      nodes: z
        .array(
          z.object({
            name: z.object({ full: word }).nullish(),
            image: z.object({ large: word }).nullish(),
          })
        )
        .nullish(),
    })
    .nullish(),
  studios: z
    .object({
      nodes: z.array(z.object({ name: z.string().nullish() })).nullish(),
    })
    .nullish(),
  nextAiringEpisode: z.object({ airingAt: time, episode: time }).nullish(),
  streamingEpisodes: z
    .array(z.object({ title: word, thumbnail: word }).nullable())
    .nullish(),
  externalLinks: z
    .array(z.object({ url: word, type: word }).nullable())
    .nullish(),
  recommendations: z
    .object({
      nodes: z
        .array(z.object({ mediaRecommendation: media.nullish() }))
        .nullish(),
    })
    .nullish(),
  relations: z
    .object({
      edges: z
        .array(
          z.object({
            relationType: z.string(),
            node: z.object({ id: mediaId, type: z.string() }),
          })
        )
        .nullish(),
      nodes: z.array(media.extend({ type: word })).nullish(),
    })
    .nullish(),
}) satisfies z.ZodType<AniListMedia>;
const page = z.object({
  media: z.array(media).max(50),
  pageInfo: z
    .object({
      currentPage: time,
      lastPage: time.nullish(),
      total: time.nullish(),
      perPage: time.nullish(),
      hasNextPage: z.boolean(),
    })
    .optional(),
  degraded: z.boolean().optional(),
});
export const scheduleSchema = z.object({
  degraded: z.boolean().optional(),
  airingSchedules: z
    .array(z.object({ airingAt: time, episode: time, media }))
    .max(200),
});
const resource = z.enum(['browse', 'search', 'title', 'schedule']);
type Resource = z.infer<typeof resource>;

export async function readWebCatalog(
  name: string,
  params: URLSearchParams,
  signal?: AbortSignal
) {
  const key = resource.parse(name);
  const browser = typeof window !== 'undefined';
  const base = browser
    ? ''
    : (process.env.ANIVEY_API_URL ??
      (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:4000' : ''));
  if (
    !browser &&
    (!base ||
      process.env.ANIVEY_CATALOG === 'off' ||
      (key === 'search' && process.env.ANIVEY_SEARCH === 'off'))
  )
    throw new ApiError('Catalog disabled', 503);
  const url = browser
    ? '/api/anivey/catalog/' + key + '?' + params
    : new URL('/api/v1/web/' + key + '?' + params, base);
  const timeout = AbortSignal.timeout(browser ? 8000 : 6500);
  const response = await fetch(url, {
    signal:
      signal && AbortSignal.any ? AbortSignal.any([signal, timeout]) : timeout,
    redirect: 'error',
    cache: 'no-store',
  });
  if (response.status === 404 && !browser) {
    // A pre-migration API returns Nest's route-level 404, not a catalog miss.
    const body = await response.json().catch(() => null);
    if (body?.message?.startsWith?.('Cannot GET '))
      throw new ApiError('Web catalog not installed', 503);
  }
  if (!response.ok)
    throw new ApiError('Catalog request failed', response.status);
  const payload: unknown = await response.json();
  if (key === 'title') {
    const result = title.parse(payload);
    if (result.id !== Number(params.get('id')))
      throw new ApiError('Catalog identity mismatch', 409);
    assertAnimeMediaAllowed(result);
    return result;
  }
  if (key === 'schedule') return scheduleSchema.parse(payload);
  const result = page.parse(payload);
  if (
    key === 'browse' &&
    result.pageInfo?.currentPage !== Number(params.get('page') ?? 1)
  )
    throw new ApiError('Unexpected page', 502);
  return { ...result, media: filterAniListMediaArray(result.media) };
}

async function primary<S extends z.ZodType>(
  key: Resource,
  params: URLSearchParams,
  schema: S,
  signal?: AbortSignal
): Promise<z.output<S> | null> {
  try {
    return schema.parse(await readWebCatalog(key, params, signal));
  } catch (err) {
    signal?.throwIfAborted();
    if (
      err instanceof ApiError &&
      err.status >= 400 &&
      err.status < 500 &&
      err.status !== 429
    )
      throw err;
    if (err instanceof z.ZodError)
      throw new ApiError('Invalid catalog response', 502);
    return null;
  }
}
export function catalogPage(input: AniListPageParams, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(input.page ?? 1),
    perPage: String(input.perPage ?? 20),
  });
  if (input.search) params.set('q', searchQuery.parse(input.search));
  else {
    if (input.sort?.length) params.set('sort', input.sort[0]);
    for (const k of ['genre', 'status', 'format', 'adult'] as const)
      if (input[k]) params.set(k, input[k]);
  }
  return primary(input.search ? 'search' : 'browse', params, page, signal);
}
export function catalogTitle(id: number) {
  return primary(
    'title',
    new URLSearchParams({ id: String(mediaId.parse(id)) }),
    title
  );
}
export function catalogSchedule(date: string, signal?: AbortSignal) {
  return primary(
    'schedule',
    new URLSearchParams({ date: z.iso.date().parse(date) }),
    scheduleSchema,
    signal
  );
}
