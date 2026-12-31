'use client';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';
import { Pagination } from '@/components/ui/Pagination';
import { ErrorState } from '@/components/ui/states/ErrorState';
import { Card } from '@/features/catalog/ui/Card/Card';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { catalogUrl, type CatalogParams } from '../filters';

export type Results = Promise<{
  items: AnimeInfo[];
  failed: boolean;
  more: boolean;
  total?: number;
  /** Number of pages, when the source knows it. */
  last?: number;
}>;
export type CatalogProps = { params: CatalogParams; results: Results };

export function Count({
  results,
  narrowed,
}: {
  results: Results;
  narrowed: boolean;
}) {
  const { t } = useTranslation('common');
  const { items, total, failed } = use(results);
  if (failed) return null;
  const count = total ?? items.length;
  // AniList answers 5000 for any long list, so with filters the number says nothing.
  if (count === 5000 && narrowed) return null;
  return count + (count === 5000 ? '+ ' : ' ') + t('nav.anime');
}

export function Placeholders({ mode }: { mode?: string }) {
  const { t } = useTranslation('common');
  return (
    <div
      className={'av-grid ' + (mode ?? 'grid')}
      aria-busy="true"
      role="status"
      aria-label={t('actions.loading')}
    >
      {Array.from({ length: 15 }, (_, i) => (
        <div key={i} aria-hidden className="catalog-reserve">
          <i />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

export function Cards({
  params,
  results,
  onPage,
}: CatalogProps & { onPage: (page: number) => void }) {
  const { t } = useTranslation('common'),
    router = useRouter();
  const { page, mode } = params;
  const { items, more, last, failed } = use(results);
  return (
    <>
      <h2 className="sr-only">{t('nav.catalog')}</h2>
      <div className={'av-grid ' + (mode ?? 'grid')}>
        {items.map((anime, i) => (
          <Card
            key={anime.id}
            anime={anime}
            priority={i < 2}
            posterEager={i < 6}
          />
        ))}
      </div>
      {failed ? (
        <ErrorState
          message={t('search.unavailable')}
          onRetry={() => router.refresh()}
        />
      ) : (
        !items.length && (
          <p role="status">
            {t('search.noMatches')}{' '}
            <button onClick={() => router.push('/anime')}>
              {t('browse.reset')}
            </button>
          </p>
        )
      )}
      {!failed && (
        <Pagination
          base={catalogUrl({ ...params, page: 1 })}
          page={page}
          last={last}
          more={more}
          onPage={onPage}
        />
      )}
    </>
  );
}
