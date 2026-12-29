import { mediaHasBlockedGenre } from '@/lib/anime-content-policy';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { mediaId as id, searchQuery } from './contracts';
import { ApiError } from '@/lib/errors/ApiError';
import { z } from 'zod';

const schema = z.object({
  items: z
    .array(
      z.object({
        anilist_id: id.nullable(),
        title_uk: z.string().nullable(),
        title_en: z.string(),
      })
    )
    .max(50),
});

export class CatalogError extends ApiError {
  constructor(status: number) {
    super('AniVey catalog request failed', status, 'catalog_error');
  }
}

export function createCatalog(base: string) {
  const origin = new URL(base);
  if (
    !['http:', 'https:'].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    origin.pathname !== '/'
  )
    throw new Error('Invalid AniVey API URL');

  async function get(path: string, signal: AbortSignal) {
    const url = new URL('/api/v1/' + path, origin);
    const response = await fetch(url, {
      signal,
      cache: 'no-store',
      redirect: 'error',
    });
    if (!response.ok) throw new CatalogError(response.status);
    return response.json();
  }

  return {
    async teams() {
      const result = await get('teams', AbortSignal.timeout(6000));
      return z
        .object({
          items: z.array(
            z.object({
              name: z.string().min(1),
              titles: z.number().int().nonnegative(),
            })
          ),
        })
        .parse(result).items;
    },
    async teamTitles(team: string, page: number, limit: number, sort: string) {
      return this.browseLocal({ team }, page, limit, sort);
    },
    async browseLocal(
      filters: Record<string, string>,
      page: number,
      limit: number,
      sort: string
    ) {
      const team = filters.team;
      const query = new URLSearchParams({
        ...filters,
        has_anilist: 'true',
        page: String(page),
        limit: String(limit),
        sort,
      });
      const result = await get('anime?' + query, AbortSignal.timeout(6000));
      const data = z
        .object({
          total: z.number().int().nonnegative(),
          items: z
            .array(
              z.object({
                anilist_id: id,
                title_en: z.string(),
                title_native: z.string().nullish(),
                poster: z.string().nullish(),
                genres: z.array(z.string()),
                teams: z.array(z.string()),
                format: z.string().nullish(),
                episodes: z.number().nullish(),
                year: z.number().nullish(),
                score: z.number().nullish(),
              })
            )
            .max(50),
        })
        .parse(result);
      const items: AnimeInfo[] = data.items
        .filter(
          (x) =>
            (!team || x.teams.includes(team)) && !mediaHasBlockedGenre(x.genres)
        )
        .map((x) => ({
          id: String(x.anilist_id),
          data_id: x.anilist_id,
          title: x.title_en,
          japanese_title: x.title_native ?? '',
          genres: x.genres,
          teams: x.teams,
          poster:
            x.poster?.startsWith('https://s4.anilist.co/') ||
            x.poster?.startsWith(
              'https://cdn.anihub.in.ua/file/media-bucket-anihub/media/anime/posters/'
            )
              ? x.poster
              : '',
          tvInfo: {
            showType: x.format ?? '',
            duration: '',
            releaseDate: x.year ? String(x.year) : '',
            quality: '',
            episodeTotal: x.episodes ? String(x.episodes) : undefined,
            rating: x.score ? x.score / 10 + '/10' : undefined,
          },
        }));
      return { items, total: data.total };
    },
    async search(query: string, signal = AbortSignal.timeout(3500)) {
      const params = new URLSearchParams({
        q: searchQuery.parse(query),
        limit: '50',
      });
      return schema.parse(await get('anime?' + params, signal)).items;
    },
    async resolveAniListId(
      anilistId: number,
      signal = AbortSignal.timeout(3500)
    ) {
      const path = 'anilist/' + id.parse(anilistId);
      const result = await get(path, signal);
      return z.object({ id }).parse(result).id;
    },
  };
}
