'use client';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query/keys';
import { STALE_TIME } from '@/lib/query/stale-time';
import { getNextEpisodesAnime } from '@/lib/api/schedule';
import { kyivReleases } from '@/lib/schedule/kyiv-releases';

function options(client: QueryClient, date: string) {
  return {
    queryKey: [...queryKeys.schedule(date), 'Kyiv'],
    staleTime: STALE_TIME.schedule,
    // A hidden retry only doubles the wait. The error has its own button.
    retry: false,
    queryFn: async () => {
      // A Kyiv calendar day spans two UTC catalog dates. Share each half across adjacent dates.
      const previous = new Date(Date.parse(date + 'T00:00:00Z') - 86400000)
        .toISOString()
        .slice(0, 10);
      const pages = await Promise.all(
        [previous, date].map((utc) =>
          client.fetchQuery({
            queryKey: queryKeys.schedule(utc),
            queryFn: () => getNextEpisodesAnime(utc),
            staleTime: STALE_TIME.schedule,
            retry: false,
          })
        )
      );
      return { date, items: kyivReleases(date, pages.flat()) };
    },
  };
}
export function useScheduleQuery(date: string) {
  const client = useQueryClient();
  const query = useQuery({
    ...options(client, date),
    enabled: !!date,
    placeholderData: keepPreviousData,
    // A failed day repairs itself while it stays on screen.
    refetchInterval: ({ state }) => (state.status === 'error' ? 15000 : false),
  });
  return {
    data: query.data?.items,
    displayed: query.data?.date,
    isPending: query.isPending,
    isPlaceholderData: query.isPlaceholderData,
    isError: query.isError,
    refetch: query.refetch,
    warm: (target: string) => client.prefetchQuery(options(client, target)),
  };
}
