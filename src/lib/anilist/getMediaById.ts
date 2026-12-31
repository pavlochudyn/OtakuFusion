import { catalogTitle } from '@/lib/api/web-catalog';
import { assertAnimeMediaAllowed } from '@/lib/anime-content-policy';
import { ApiError } from '@/lib/errors/ApiError';

import { anilistRequest } from './client';
import type { AniListMedia } from './types';

const ANILIST_MEDIA_BY_ID_TTL_MS = 12 * 60 * 1000;
const anilistMediaByIdCache = new Map<
  number,
  { media: AniListMedia; cachedAt: number }
>();
const anilistMediaByIdInFlight = new Map<number, Promise<AniListMedia>>();

export function cachedMedia(id: number) {
  const cached = anilistMediaByIdCache.get(id);
  return cached && Date.now() - cached.cachedAt < ANILIST_MEDIA_BY_ID_TTL_MS
    ? cached.media
    : null;
}
/** Store complete title data only. Card data lacks fields the title page needs. */
export function rememberMedia(media: AniListMedia) {
  if (media.degraded) return;
  if (anilistMediaByIdCache.size >= 500) {
    const oldest = anilistMediaByIdCache.keys().next().value;
    if (oldest !== undefined) anilistMediaByIdCache.delete(oldest);
  }
  anilistMediaByIdCache.set(media.id, { media, cachedAt: Date.now() });
}

export async function getAniListMediaById(id: string): Promise<AniListMedia> {
  const parsedId = Number(id);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new ApiError('Invalid AniList id', 400);
  }

  const cached = cachedMedia(parsedId);
  if (cached) return cached;

  const inflight = anilistMediaByIdInFlight.get(parsedId);
  if (inflight) return inflight;

  const promise = fetchAniListMediaByIdUncached(parsedId)
    .then((media) => {
      rememberMedia(media);
      return media;
    })
    .finally(() => {
      if (anilistMediaByIdInFlight.get(parsedId) === promise) {
        anilistMediaByIdInFlight.delete(parsedId);
      }
    });

  anilistMediaByIdInFlight.set(parsedId, promise);
  return promise;
}

async function fetchAniListMediaByIdUncached(
  parsedId: number
): Promise<AniListMedia> {
  const primary = await catalogTitle(parsedId);
  if (primary) return primary;
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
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
        isAdult
        genres
        synonyms
        startDate {
          year
          month
          day
        }
        trailer { id site thumbnail }
        characters(sort:ROLE,perPage:4) { nodes { name { full } image { large } } }
        studios(isMain: true) {
          nodes {
            name
          }
        }
        recommendations(sort: RATING_DESC, perPage: 12) {
          nodes {
            mediaRecommendation {
              id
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
              isAdult
              startDate {
                year
                month
                day
              }
            }
          }
        }
        relations { edges { relationType node { id type } }
          nodes { type genres
            id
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
            isAdult
            startDate {
              year
              month
              day
            }
          }
        }
        nextAiringEpisode {
          airingAt
          episode
        }
        streamingEpisodes { thumbnail
          title
        }
        externalLinks { url type }
      }
    }
  `;

  const data = await anilistRequest<{ Media: AniListMedia | null }>(query, {
    id: parsedId,
  });

  if (!data.Media) {
    throw new ApiError('Anime not found in AniList', 404);
  }

  if (data.Media.id !== parsedId)
    throw new ApiError('Unexpected media identity', 409);
  assertAnimeMediaAllowed(data.Media);
  return data.Media;
}
