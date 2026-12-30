import { useQuery } from '@tanstack/react-query';
import type { Snapshot } from '../../lib/list';

export type AniListStats = Snapshot['counts'] & {
  averageScore?: number | null;
  ratings?: number | null;
};

export function useAniListStats(animeId: string) {
  return useQuery({
    enabled: !!animeId,
    queryKey: ['anilist-distribution', animeId],
    queryFn: async ({ signal }): Promise<AniListStats> => {
      const res = await fetch(
        '/api/anilist/distribution/' + encodeURIComponent(animeId),
        { signal }
      );
      if (!res.ok) throw Error('AniList unavailable');
      return res.json();
    },
    staleTime: 900000,
    retry: false,
  });
}
