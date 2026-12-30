import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { type Status } from '@/features/watch/lib/list';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';

export type LibraryRow = {
  score: number;
  progress: number;
  animeId: number;
  status: Status;
  anime?: AnimeInfo | null;
};
/** Rows of the viewer's list, without titles and posters. */
export function useShelf() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['shelf', user?.id, false],
    enabled: !!user,
    staleTime: 30000,
    queryFn: async ({ signal }): Promise<LibraryRow[]> => {
      const r = await fetch('/api/library', {
        signal,
      });
      if (!r.ok) throw Error();
      return r.json();
    },
  });
}
// Two independent lanes keep the first screen responsive without bursting AniList.
function createQueue() {
  const lanes = [Promise.resolve(), Promise.resolve()];
  let next = 0;
  return (load: () => Promise<LibraryRow[]>) => {
    const index = next++ % lanes.length;
    const task = lanes[index].then(load);
    lanes[index] = task.then(
      () => {},
      () => {}
    );
    return task;
  };
}

/** The same rows with anime details, loaded 50 at a time. */
export function useLibraryCards() {
  const shelf = useShelf();
  const { user } = useAuth();
  const enqueue = useMemo(() => createQueue(), []);
  const batches = useMemo(() => {
    const ids = (shelf.data ?? []).map((row) => row.animeId);
    return Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) =>
      ids.slice(i * 50, i * 50 + 50)
    );
  }, [shelf.data]);
  const cards = useQueries({
    queries: batches.map((ids) => ({
      queryKey: ['library-cards', user?.id, ids],
      staleTime: (query: { state: { data: LibraryRow[] | undefined } }) =>
        query.state.data?.some((row) => !row.anime) ? 0 : 300000,
      retry: false,
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        enqueue(async (): Promise<LibraryRow[]> => {
          signal.throwIfAborted();
          const res = await fetch('/api/library?cards&ids=' + ids.join(','), {
            signal,
          });
          if (!res.ok) throw Error('Library cards unavailable');
          return res.json();
        }),
    })),
  });
  const metadata = new Map<number, AnimeInfo | null>();
  for (const batch of cards)
    for (const row of batch.data ?? [])
      metadata.set(row.animeId, row.anime ?? null);
  const data = shelf.data?.flatMap((row, i) => {
    const batch = cards[Math.floor(i / 50)];
    // A successful batch omits titles excluded by the content policy.
    if (batch.data && !metadata.has(row.animeId)) return [];
    return [
      {
        ...row,
        anime:
          metadata.get(row.animeId) ?? (batch.isPending ? undefined : null),
      },
    ];
  });
  return { ...shelf, data, pending: cards.some((b) => b.isPending) };
}
