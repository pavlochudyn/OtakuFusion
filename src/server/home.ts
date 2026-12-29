import { cardPreview } from '@/server/card-preview';
import 'server-only';
import { unstable_cache } from 'next/cache';
import { publicMedia, isRefresh } from './public-media';
import {
  getAniListMediaPage,
  mapAniListMediaToAnimeInfo,
  mapAniListMediaToSpotlight,
  mapAniListMediaToTrending,
} from '@/lib/anilist';
import { createCatalog } from '@/server/anivey/catalog';

type Page = Awaited<ReturnType<typeof getAniListMediaPage>>;
type Params = Parameters<typeof getAniListMediaPage>[0];

// Only the fixed public home queries reach this cache. Never retain failed or degraded responses.
export function createHomeLoader(fetchPage = getAniListMediaPage) {
  const pages = new Map<string, { until: number; page: Page }>();
  const pending = new Map<string, Promise<Page>>();
  return function loadSection(params: Params): Promise<Page> {
    const key = JSON.stringify(params);
    const hit = pages.get(key);
    if (hit && hit.until > Date.now()) return Promise.resolve(hit.page);
    const active = pending.get(key);
    if (active) return active;
    const request = fetchPage(params)
      .then((page) => {
        if (page.media?.length && !('degraded' in page && page.degraded)) {
          pages.set(key, { page, until: Date.now() + 120000 });
        }
        return page;
      })
      .catch(() => {
        console.warn('[home] unavailable section', params.sort);
        return { media: [] };
      })
      .finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
  };
}
const loadSection = createHomeLoader(publicMedia);
function homePage(params: Params) {
  return isRefresh() ? publicMedia(params, true) : loadSection(params);
}
function posters(page: Page) {
  return (page.media ?? [])
    .map(mapAniListMediaToAnimeInfo)
    .filter((item) => item.poster)
    .slice(0, 5)
    .map(({ id, poster }) => ({ id, poster }));
}
function featured(spotlightsPage: Awaited<ReturnType<typeof loadSection>>) {
  const rawSpotlightsMedia = spotlightsPage.media ?? [];
  const spotlightsMedia = rawSpotlightsMedia
    .slice()
    .sort(
      (a, b) => Number(Boolean(b.bannerImage)) - Number(Boolean(a.bannerImage))
    )
    .slice(0, 10);
  const trendingMedia = rawSpotlightsMedia.slice(0, 12);

  const spotlights = spotlightsMedia
    .map(mapAniListMediaToSpotlight)
    .map(
      ({
        id,
        poster,
        title,
        japanese_title,
        genres,
        scorePercent,
        heroImageUrl,
      }) => ({
        id,
        poster,
        title,
        japanese_title,
        genres,
        scorePercent,
        heroImageUrl,
      })
    );

  return {
    spotlights,
    trending: trendingMedia.map((media, index) =>
      mapAniListMediaToTrending(media, index)
    ),
  };
}
const recentUkrainian = unstable_cache(
  async (base: string) => {
    const row = await createCatalog(base).browseLocal(
      { uk: 'true' },
      1,
      18,
      'updated'
    );
    if (!row.items.length) throw new Error('Empty Ukrainian feed');
    return row;
  },
  ['home-uk-v1'],
  { revalidate: 300 }
);
async function ukrainian() {
  const base =
    process.env.ANIVEY_API_URL ??
    (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:4000' : '');
  if (!base || process.env.ANIVEY_CATALOG === 'off') return [];
  try {
    const { items } = await recentUkrainian(base);
    return Array.from(new Map(items.map((item) => [item.id, item])).values());
  } catch (error) {
    if (isRefresh()) throw error;
    return [];
  }
}
export function startHomeFeeds(load = homePage) {
  return {
    ukrainian: ukrainian(),
    featured: load({ perPage: 24, sort: ['TRENDING_DESC'] }).then(featured),
    topAiring: load({
      perPage: 20,
      sort: ['START_DATE_DESC'],
      status: 'RELEASING',
    }).then((page) =>
      (page.media ?? []).map(mapAniListMediaToAnimeInfo).map(cardPreview)
    ),
    mostFavorite: load({ perPage: 20, sort: ['FAVOURITES_DESC'] }).then(
      posters
    ),
    latestCompleted: load({
      perPage: 20,
      sort: ['END_DATE_DESC'],
      status: 'FINISHED',
    }).then(posters),
    latestEpisode: load({
      perPage: 24,
      sort: ['POPULARITY_DESC'],
      status: 'NOT_YET_RELEASED',
    }).then((page) =>
      (page.media ?? []).map(mapAniListMediaToAnimeInfo).map(cardPreview)
    ),
    movies: load({
      perPage: 16,
      sort: ['POPULARITY_DESC'],
      format: 'MOVIE',
    }).then(posters),
    ranked: load({ perPage: 16, sort: ['SCORE_DESC'] }).then(posters),
  };
}
export type HomeFeeds = ReturnType<typeof startHomeFeeds>;
