'use client';
import { use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { ErrorState } from '@/components/ui/states/ErrorState';
import { Card } from '@/features/catalog/ui/Card/Card';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { catalogUrl, type CatalogParams } from '../filters';

export type Results = Promise<{
  items: AnimeInfo[];
  failed: boolean;
  more: boolean;
  total?: number;
}>;
export type CatalogProps = { params: CatalogParams; results: Results };

export function Count({ results }: { results: Results }) {
  const { t } = useTranslation('common');
  const { items, total, failed } = use(results);
  return failed ? null : (total ?? items.length) + ' ' + t('nav.anime');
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

export function Cards({ params, results }: CatalogProps) {
  const { t } = useTranslation('common'),
    router = useRouter();
  const { page, mode } = params;
  const { items, more, failed } = use(results);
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
      {!failed && (page > 1 || more) && (
        <nav>
          {page > 1 && (
            <Link
              href={catalogUrl({ ...params, page: page - 1 })}
              aria-label={t('actions.previous')}
            >
              <ChevronLeft />
            </Link>
          )}
          <b>{page}</b>
          {more && (
            <Link
              href={catalogUrl({ ...params, page: page + 1 })}
              aria-label={t('actions.next')}
            >
              <ChevronRight />
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
