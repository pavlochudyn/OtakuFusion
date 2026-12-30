import { getAniListScheduleByDate } from '@/lib/anilist';
import type { ScheduleAnime } from '@/shared/types/GlobalAnimeTypes';

/** One day for the calendar. Fails within seconds: the reader can retry or pick another day. */
export function getNextEpisodesAnime(date: string): Promise<ScheduleAnime[]> {
  return getAniListScheduleByDate(date, {
    signal: AbortSignal.timeout(7000),
    attempts: 1,
  });
}
