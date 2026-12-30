'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { useAuth } from '@/context/AuthContext';
import {
  resolveReturnPath,
  withNextQuery,
} from '@/features/auth/lib/safe-next-path';
import { addFavoriteAnime, removeFavoriteAnime } from '@/lib/api/favorites';
import { useIsFavoriteAnime } from '@/hooks/useFavorites';
import { queryKeys } from '@/lib/query/keys';
import { toast } from '@/lib/toast';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { cn } from '@/lib/utils';

// Streamed cards may hydrate after the parent has already resolved the session.
const subscribe = () => () => {};
const client = () => true;
const server = () => false;
function toastSignInToSaveFavorites(t: (key: string) => string) {
  const nextPath = resolveReturnPath(
    window.location.pathname,
    window.location.search
  );
  toast(
    <span className="of-auth-toast">
      {t('toast.signInFavorites')}{' '}
      <Link href={withNextQuery('/auth/login', nextPath)}>
        {t('auth.logIn')}
      </Link>
      <span aria-hidden> · </span>
      <Link href={withNextQuery('/auth/register', nextPath)}>
        {t('auth.register')}
      </Link>
    </span>
  );
}

interface FavoriteBookmarkProps {
  anime: AnimeInfo;
  iconClassName?: string;
  buttonClassName?: string;
  variant?: 'default' | 'square';
}

export function FavoriteBookmark({
  anime,
  iconClassName,
  buttonClassName,
  variant = 'default',
}: FavoriteBookmarkProps) {
  const { t } = useTranslation('common');
  const { user, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const hydrated = useSyncExternalStore(subscribe, client, server);
  const isFavorite = useIsFavoriteAnime(anime.id) && hydrated;

  const mutation = useMutation({
    mutationFn: async () => {
      if (isFavorite) await removeFavoriteAnime(anime.id);
      else await addFavoriteAnime(anime.id);
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.favorites });
      const previousFavorites =
        queryClient.getQueryData<AnimeInfo[]>(queryKeys.favorites) ?? [];
      const nextFavorites = isFavorite
        ? previousFavorites.filter((item) => item.id !== anime.id)
        : [anime, ...previousFavorites.filter((item) => item.id !== anime.id)];
      queryClient.setQueryData<AnimeInfo[]>(queryKeys.favorites, nextFavorites);
      return { previousFavorites };
    },
    onError: (err: Error, _variables, context) => {
      if (context) {
        queryClient.setQueryData<AnimeInfo[]>(
          queryKeys.favorites,
          context.previousFavorites
        );
      }
      if (err.message === 'Unauthorized') {
        toastSignInToSaveFavorites(t);
        return;
      }
      toast.error(t('toast.favoritesUpdate'));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites });
    },
  });

  const isSquare = variant === 'square';

  return (
    <button
      type="button"
      className={cn(
        'pointer-events-auto focus-visible:ring-2 focus-visible:ring-[var(--color-brand-orange)] focus-visible:outline-none disabled:opacity-50',
        isSquare
          ? cn(buttonClassName, isFavorite && `${buttonClassName}--active`)
          : cn('rounded-md p-0.5', iconClassName)
      )}
      data-way-tip="end"
      aria-pressed={isFavorite}
      aria-label={
        isFavorite ? t('watch.removeFromWatchlist') : t('watch.saveToWatchlist')
      }
      disabled={!hydrated || isLoading || mutation.isPending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
          toastSignInToSaveFavorites(t);
          return;
        }
        mutation.mutate();
      }}
    >
      <Bookmark
        className={cn(
          iconClassName,
          !isSquare && isFavorite && 'fill-[var(--color-brand-orange)]'
        )}
        strokeWidth={isSquare ? 1.75 : 2}
        fill={isFavorite ? 'currentColor' : 'none'}
        aria-hidden
      />
    </button>
  );
}
