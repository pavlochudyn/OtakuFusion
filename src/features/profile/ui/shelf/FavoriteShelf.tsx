'use client';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { Card } from '@/features/catalog/ui/Card/Card';
import { useFavoritesQuery } from '@/hooks/useFavorites';
import { CardBone } from '../ProfileSkeleton';
import '../ViewerLibrary.scss';

export function FavoriteShelf() {
  const { t } = useTranslation('common');
  const f = useFavoritesQuery(true);
  return (
    <section className="profile-panel board-favorites av-library embedded">
      <h2>
        {t('profile.favorites')}{' '}
        <Link href="/profile/favorites?tab=favorites">
          {t('actions.viewAll')} →
        </Link>
      </h2>
      {f.isError && !f.data ? (
        <RetryButton busy={f.isFetching} retry={f.refetch}>
          {t('lists.retryFavorites')}
        </RetryButton>
      ) : f.isLoading ? (
        <div className="av-saved-grid" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <CardBone key={i} />
          ))}
        </div>
      ) : !f.data?.length ? (
        <Link href="/anime" className="empty-fav">
          <Bookmark size={20} />
          {t('lists.bookmark')}
          <small>{t('lists.explore')}</small>
        </Link>
      ) : (
        <div className="av-saved-grid">
          {f.data.slice(0, 5).map((anime) => (
            <Card key={anime.id} anime={anime} />
          ))}
        </div>
      )}
    </section>
  );
}
