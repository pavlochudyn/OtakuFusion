import { catalogTitle } from '@/lib/api/web-catalog';
import { isBlockedAnimeMedia } from '@/lib/anime-content-policy';
import { ApiError } from '@/lib/errors/ApiError';
import { anilistRequest } from './client';
import { cachedMedia, rememberMedia } from './getMediaById';
import type { AniListMedia } from './types';

const BATCH = 50;
/** Everything a card needs, without the heavy title page fields. */
export const CARD_MEDIA_QUERY =
  'query($ids:[Int]){Page(perPage:50){media(id_in:$ids,type:ANIME){id idMal title{romaji english native} coverImage{extraLarge large medium} format duration status episodes averageScore seasonYear genres synonyms isAdult startDate{year month day}}}}';

/**
 * Loads cards for many titles. Our own catalog goes first, then AniList gets
 * one request per 50 titles that are left.
 * A blocked title maps to null. A title that could not be loaded is absent.
 */
export async function getAniListMediaCards(ids: number[]) {
  const found = new Map<number, AniListMedia | null>();
  const add = (media: AniListMedia) =>
    found.set(media.id, isBlockedAnimeMedia(media) ? null : media);
  await Promise.all(
    ids.map(async (id) => {
      const cached = cachedMedia(id);
      if (cached) return add(cached);
      try {
        const media = await catalogTitle(id);
        if (!media) return;
        rememberMedia(media);
        add(media);
      } catch (err) {
        if (err instanceof ApiError && err.code === 'CONTENT_BLOCKED')
          found.set(id, null);
      }
    })
  );
  const rest = ids.filter((id) => !found.has(id));
  for (let i = 0; i < rest.length; i += BATCH) {
    try {
      const { Page } = await anilistRequest<{
        Page: { media: AniListMedia[] };
      }>(CARD_MEDIA_QUERY, { ids: rest.slice(i, i + BATCH) });
      Page.media.forEach(add);
    } catch {
      // AniList is down or busy. More batches would only make it worse.
      break;
    }
  }
  return found;
}
