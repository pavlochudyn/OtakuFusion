'use client';
import { Suspense } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import { ErrorState } from '@/components/ui/states/ErrorState';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { Podium, type RankedAnime } from './Podium';
import { ExtraCards, RankedCards, Slots, Total } from './RankedCards';
import '../Special.scss';

export function Ranking({
  failed,
  top,
  extra,
  items,
}: {
  failed: boolean;
  top: boolean;
  extra?: Promise<AnimeInfo[] | null>;
  items: RankedAnime[];
}) {
  const { t } = useTranslation('common');
  if (top && failed && !items.length) return <ErrorState fullPage />;
  return (
    <>
      {top && <Podium items={items} />}
      <section className="av-ranking">
        <header>
          <h2>
            {top ? (
              <>
                {t('nav.top')}
                {extra && (
                  <Suspense fallback={null}>
                    <Total first={items.length} extra={extra} />
                  </Suspense>
                )}
              </>
            ) : (
              t('home.topAiring')
            )}
          </h2>
          <Link
            href={top ? '/anime?sort=SCORE_DESC' : '/anime?status=RELEASING'}
          >
            {t('browse.all')} ↗
          </Link>
        </header>
        {failed ? (
          <ErrorState />
        ) : (
          !items.length && <p role="status">{t('search.noMatches')}</p>
        )}
        <div>
          <RankedCards items={items} top={top} />
          {extra && (
            <Suspense fallback={<Slots />}>
              <ExtraCards first={items.length} extra={extra} />
            </Suspense>
          )}
        </div>
      </section>
    </>
  );
}
