'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchFavorites } from '@/lib/api/favorites';
import { queryKeys } from '@/lib/query/keys';
import { STALE_TIME } from '@/lib/query/stale-time';

export function useFavoritesQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.favorites,
    queryFn: fetchFavorites,
    enabled,
    // Titles without a poster could not be loaded yet. Try them again sooner.
    staleTime: (query) =>
      query.state.data?.some((item) => !item.poster)
        ? 30_000
        : STALE_TIME.favorites,
  });
}

/** Same key as `FavoriteBookmark` — one request shared by all subscribers. */
export function useIsFavoriteAnime(animeId: string) {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: queryKeys.favorites,
    queryFn: fetchFavorites,
    enabled: !!user,
    staleTime: STALE_TIME.favorites,
    select: (items) => items.some((item) => item.id === animeId),
  });
  return !!user && !!data;
}
