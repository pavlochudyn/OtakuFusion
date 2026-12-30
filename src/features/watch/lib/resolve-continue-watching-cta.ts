import type { ContinueWatchingEntry } from '@/shared/types/ContinueWatchingEntry';

export function findContinueWatchingEntry(
  list: ContinueWatchingEntry[],
  animeId: string,
  dataId?: number,
): ContinueWatchingEntry | undefined {
  return list.find(
    (item) =>
      item.id === animeId ||
      (dataId != null && Number.isFinite(dataId) && item.data_id === dataId),
  );
}
