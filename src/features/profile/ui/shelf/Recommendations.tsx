'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/i18n/useTranslation';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/features/catalog/ui/Card/Card';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { PicksSkeleton } from '../ProfileSkeleton';
import { useShelf } from './useLibraryCards';
import '../ViewerLibrary.scss';

export function Recommendations() {
  const { t } = useTranslation('common');
  const shelf = useShelf();
  const rows = shelf.data ?? [];
  const { user } = useAuth();
  const picks = useQuery({
    queryKey: ['shelf', user?.id, 'picks'],
    enabled:
      !!user &&
      rows.some((r) => r.status === 'COMPLETED' || r.status === 'WATCHING'),
    staleTime: 300000,
    retry: false,
    queryFn: async ({ signal }): Promise<AnimeInfo[]> => {
      const res = await fetch('/api/library/picks', { signal });
      if (!res.ok) throw Error('Recommendations unavailable');
      return res.json();
    },
  });

  // isLoading is false for viewers without a list, so they never see the placeholder.
  if (shelf.isLoading || picks.isLoading) return <PicksSkeleton />;
  if (!picks.data?.length) return null;
  return (
    <section className="profile-panel board-picks">
      <h2 id="profile-picks-title">
        {t('lists.forYou')} <small>{t('lists.basedOn')}</small>
      </h2>
      <div
        className="profile-picks"
        role="region"
        aria-labelledby="profile-picks-title"
        tabIndex={0}
      >
        {picks.data.map((anime) => (
          <Card key={anime.id} anime={anime} />
        ))}
      </div>
    </section>
  );
}
