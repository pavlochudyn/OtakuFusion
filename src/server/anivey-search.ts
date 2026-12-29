import { catalogPage } from '@/lib/api/web-catalog';
import { filterAniListMediaArray } from '@/lib/anime-content-policy';
import { searchResponse } from './anivey/contracts';
import { createCatalog } from './anivey/catalog';

export async function searchAniVey(query: string, base: string) {
  if (
    process.env.ANIVEY_API_URL === base ||
    process.env.NODE_ENV === 'development'
  ) {
    const result = await catalogPage({ search: query, perPage: 50 });
    if (result) return result.media;
  }
  const signal = AbortSignal.timeout(3500);
  const items = await createCatalog(base).search(query, signal);
  const aliases = new Map<number, string[]>();
  for (const row of items) {
    if (row.anilist_id)
      aliases.set(row.anilist_id, [
        row.title_en,
        ...(row.title_uk ? [row.title_uk] : []),
      ]);
  }
  if (!aliases.size) return [];
  // Resolve canonical artwork, genres and watch IDs before exposing results.
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    redirect: 'error',
    cache: 'no-store',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query:
        'query ($ids:[Int]) { Page(perPage:50) { media(type:ANIME,id_in:$ids) { id title {english romaji native} synonyms coverImage {extraLarge large medium} format duration status episodes averageScore popularity favourites seasonYear isAdult genres startDate {year month day} } } }',
      variables: { ids: [...aliases.keys()] },
    }),
  });
  if (!res.ok) throw Error('title validation unavailable');
  const media = searchResponse.parse(await res.json()).data.Page.media;
  return filterAniListMediaArray(media)
    .filter((m) => aliases.has(m.id))
    .map((m) => ({
      ...m,
      synonyms: [...(m.synonyms ?? []), ...(aliases.get(m.id) ?? [])],
    }));
}
