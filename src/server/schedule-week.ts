import 'server-only';
import { unstable_cache } from 'next/cache';
import { anilistRequest } from '@/lib/anilist/client';
import type { AniListAiringScheduleItem } from '@/lib/anilist/types';

const DAY = 86400;
const SPAN = 7;
const PAUSE = 15000;
const QUERY = `query ($from: Int, $to: Int, $page: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { hasNextPage }
    airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, sort: TIME) {
      episode airingAt media {
        id format isAdult genres
        coverImage { extraLarge large medium }
        title { romaji english native }
      }
    }
  }
}`;

type Page = {
  pageInfo: { hasNextPage: boolean };
  airingSchedules: AniListAiringScheduleItem[];
};

// AniList allows about 30 requests a minute. A whole week costs one or two,
// so turning calendar pages quickly stays far below the limit.
const read = unstable_cache(
  async (first: number) => {
    const list: AniListAiringScheduleItem[] = [];
    const from = first * DAY;
    for (let page = 1; page <= 8; page++) {
      const { Page } = await anilistRequest<{ Page: Page }>(
        QUERY,
        { from: from - 1, to: from + SPAN * DAY, page },
        undefined,
        1
      );
      list.push(...Page.airingSchedules);
      if (!Page.pageInfo.hasNextPage) break;
    }
    return list;
  },
  ['schedule-week-v1'],
  { revalidate: 900 }
);

const pending = new Map<number, Promise<AniListAiringScheduleItem[]>>();
let retryAt = 0;

/** Airings of one UTC day straight from AniList. Used when the AniVey API has no answer. */
export async function scheduleDay(date: string) {
  const index = Date.parse(date + 'T00:00:00Z') / 1000 / DAY;
  const first = Math.floor(index / SPAN) * SPAN;
  let week = pending.get(first);
  if (!week) {
    if (Date.now() < retryAt) throw new Error('AniList schedule is paused');
    week = read(first)
      .catch((error) => {
        retryAt = Date.now() + PAUSE;
        throw error;
      })
      .finally(() => pending.delete(first));
    pending.set(first, week);
  }
  return {
    airingSchedules: (await week).filter(
      (item) => Math.floor((item.airingAt ?? 0) / DAY) === index
    ),
  };
}
