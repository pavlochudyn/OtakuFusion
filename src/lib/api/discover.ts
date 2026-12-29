import { cardPreview } from '@/server/card-preview';
import { publicMedia, isRefresh } from '@/server/public-media';
import { mapAniListMediaToAnimeInfo } from '@/lib/anilist';
import { getDiscoverSection } from '@/shared/data/discover-nav';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';

const BROWSE_PAGE_SIZE = 24;

export interface DiscoverBrowseResult {
  items: AnimeInfo[];
  page: number;
  hasNextPage: boolean;
  lastPage: number;
}

export async function getDiscoverBrowsePage(input: {
  sectionId: string;
  page?: number;
}): Promise<DiscoverBrowseResult | null> {
  const section = getDiscoverSection(input.sectionId);
  if (!section) return null;

  const page = Math.max(1, input.page ?? 1);
  const anilistPage = await publicMedia(
    {
      page,
      perPage: BROWSE_PAGE_SIZE,
      sort: section.sort,
      status: section.status,
      format: section.format,
    },
    page === 1 && isRefresh()
  );

  const pageInfo = anilistPage.pageInfo;

  return {
    items: (anilistPage.media ?? [])
      .map(mapAniListMediaToAnimeInfo)
      .map(cardPreview),
    page,
    hasNextPage: Boolean(pageInfo?.hasNextPage),
    lastPage: pageInfo?.lastPage ?? page,
  };
}
