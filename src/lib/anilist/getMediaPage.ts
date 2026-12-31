import { catalogPage } from '@/lib/api/web-catalog';
import { filterAniListMediaArray } from '@/lib/anime-content-policy';

import { anilistRequest } from './client';
import type { AniListPageParams, AniListPageResponse } from './types';

export async function getAniListMediaPage(
  params: AniListPageParams
): Promise<AniListPageResponse> {
  const primary = await catalogPage(params);
  if (primary) return primary;
  const query = `
    query (
      $page: Int
      $perPage: Int
      $sort: [MediaSort]
      $status: MediaStatus
      $format: MediaFormat
      $genres: [String]
      $isAdult: Boolean
      $search: String
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          currentPage
          hasNextPage
          lastPage
          total
          perPage
        }
        media(
          type: ANIME
          sort: $sort
          status: $status
          format: $format
          genre_in: $genres
          genre_not_in: ["Hentai"]
          isAdult: $isAdult
          search: $search
        ) {
          id
          idMal
          title {
            romaji
            english
            native
          }
          description(asHtml: false)
          coverImage {
            extraLarge
            large
            medium
          }
          bannerImage
          format
          duration
          status
          episodes
          averageScore
          seasonYear
          genres
          synonyms
          isAdult
          startDate {
            year
            month
            day
          }
        }
      }
    }
  `;

  const data = await anilistRequest<{ Page: AniListPageResponse }>(query, {
    page: params.page ?? 1,
    perPage: params.perPage ?? 20,
    sort: params.sort ?? ['POPULARITY_DESC'],
    status: params.status,
    format: params.format,
    genres: params.genre?.split(','),
    ...(params.adult ? { isAdult: params.adult === 'true' } : {}),
    search: params.search,
  });

  const page = data.Page;
  // Direct AniList fallback lacks AniVey enrichment (e.g. dubbing teams).
  const fallback =
    Boolean(process.env.ANIVEY_API_URL) && process.env.ANIVEY_CATALOG !== 'off';
  return {
    ...page,
    ...(fallback ? { degraded: true } : {}),
    media: filterAniListMediaArray(page.media),
  };
}

/** Lightweight query for search page (no description/banner). */
export async function getAniListSearchPage(
  params: {
    search: string;
    page?: number;
    perPage?: number;
  },
  signal?: AbortSignal
): Promise<AniListPageResponse> {
  const primary = await catalogPage(params, signal);
  if (primary) return primary;
  const query = `
    query ($page: Int, $perPage: Int, $search: String) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          currentPage
          hasNextPage
          lastPage
          total
          perPage
        }
        media(type: ANIME, sort: [SEARCH_MATCH], search: $search) {
          id
          title {
            romaji
            english
            native
          }
          synonyms
          coverImage {
            extraLarge
            large
            medium
          }
          format
          duration
          status
          episodes
          averageScore
          popularity
          favourites
          seasonYear
          isAdult
          startDate {
            year
            month
            day
          }
        }
      }
    }
  `;

  const data = await anilistRequest<{ Page: AniListPageResponse }>(
    query,
    {
      page: params.page ?? 1,
      perPage: params.perPage ?? 24,
      search: params.search,
    },
    signal
  );

  const page = data.Page;
  return {
    ...page,
    media: filterAniListMediaArray(page.media),
  };
}
