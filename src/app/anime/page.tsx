import { pageMetadata } from '@/config/page-meta';
import { cardPreview } from '@/server/card-preview';
import { defaultCatalog, publicMedia } from '@/server/public-media';
import { mapAniListMediaToAnimeInfo } from '@/lib/anilist';
import { createCatalog } from '@/server/anivey/catalog';
import { parseCatalog, localOnly } from './filters';
import { Catalog } from './_components/Catalog';
export const metadata = pageMetadata('catalog');
export default async function AnimePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseCatalog(await searchParams);
  return <Catalog params={params} results={loadCatalog(params)} />;
}

// AniList serves the first 5000 titles of any list.
const ANILIST_PAGES = 200;

async function loadCatalog(params: ReturnType<typeof parseCatalog>) {
  const { sort, page, mode, ...filters } = params;
  const base =
    process.env.ANIVEY_API_URL ||
    (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:4000' : '');
  if (localOnly(params) || ['updated', 'title', 'year'].includes(sort ?? '')) {
    const result = base
      ? await createCatalog(base)
          .browseLocal(
            filters,
            page,
            25,
            sort === 'SCORE_DESC' ? 'score' : (sort ?? 'updated')
          )
          .catch(() => null)
      : null;
    return {
      items: result?.items ?? [],
      total: result?.total,
      last: result ? Math.max(1, Math.ceil(result.total / 25)) : undefined,
      failed: !result,
      more: !!result && result.total > 25 * page,
    };
  }
  void mode;
  const defaultPage =
    page === 1 &&
    (!sort || sort === 'POPULARITY_DESC') &&
    !Object.keys(filters).length;
  const data = await (
    defaultPage
      ? defaultCatalog()
      : publicMedia({
          ...filters,
          page,
          sort: [sort ?? 'POPULARITY_DESC'],
          perPage: 25,
        })
  ).catch(() => null);
  const more = Boolean(data?.pageInfo?.hasNextPage) && page < ANILIST_PAGES;
  return {
    // With filters AniList only guesses the length, so the end is known on arrival.
    last:
      more && Object.keys(filters).length
        ? undefined
        : more
          ? ANILIST_PAGES
          : page,
    total: data?.pageInfo?.total ?? undefined,
    items: data?.media?.map(mapAniListMediaToAnimeInfo).map(cardPreview) ?? [],
    failed: !data,
    more,
  };
}
