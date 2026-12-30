import { cardPreview } from '@/server/card-preview';
import { Suspense } from 'react';
import { publicMedia, isRefresh } from '@/server/public-media';
import { mapAniListMediaToAnimeInfo } from '@/lib/anilist';
import { getKyivScheduleDateString } from '@/lib/schedule/schedule-timezone';
import { Ranking } from './ranking/Ranking';
import { RankingPlaceholder } from './ranking/RankingPlaceholder';
import { Schedule } from './schedule/Schedule';

export function SpecialPage({ section }: { section: 'new' | 'top' }) {
  const top = section === 'top';
  const first = loadPage(top, 1);
  const second = top ? loadPage(true, 2) : undefined;
  return (
    <div className="av-special">
      {!top && <Schedule today={getKyivScheduleDateString()} />}
      <Suspense key={section} fallback={<RankingPlaceholder top={top} />}>
        <RankingData top={top} first={first} second={second} />
      </Suspense>
    </div>
  );
}

async function loadPage(top: boolean, page: number) {
  try {
    const result = await publicMedia(
      {
        page,
        perPage: top ? 50 : 28,
        sort: [top ? 'SCORE_DESC' : 'POPULARITY_DESC'],
        status: top ? undefined : 'RELEASING',
      },
      isRefresh()
    );
    return (result.media ?? []).map((x, i) => {
      const item = mapAniListMediaToAnimeInfo(x);
      return top && page === 1 && i < 5
        ? { ...item, banner: x.bannerImage }
        : cardPreview(item);
    });
  } catch (error) {
    if (isRefresh()) throw error;
    return null;
  }
}

type Page = ReturnType<typeof loadPage>;
async function RankingData({
  top,
  first,
  second,
}: {
  top: boolean;
  first: Page;
  second?: Page;
}) {
  const [page] = await Promise.all([first, isRefresh() ? second : undefined]);
  const items = Array.from(
    new Map((page ?? []).map((item) => [item.id, item])).values()
  );
  const existing = new Set(items.map((item) => item.id));
  const extra = second?.then(
    (rows) =>
      rows?.filter((item) => {
        if (existing.has(item.id)) return false;
        existing.add(item.id);
        return true;
      }) ?? null
  );
  if (isRefresh() && extra && !(await extra)?.length) {
    throw new Error('Missing second ranking page');
  }
  return <Ranking top={top} failed={!page} items={items} extra={extra} />;
}
