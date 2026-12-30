'use client';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { Card } from '@/features/catalog/ui/Card/Card';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { HomeNewsCard } from './HomeNewsCard';
import { useStripScroll } from './useStripScroll';

export function HomeShelf({
  title,
  items,
  href,
  wide = false,
}: {
  title: string;
  items: AnimeInfo[];
  href: string;
  wide?: boolean;
}) {
  const { row, atStart, atEnd, move } = useStripScroll(items);
  const { t } = useTranslation('common');
  return (
    <section className={wide ? 'av-shelf wide' : 'av-shelf'}>
      <header>
        <h2>{title}</h2>
        <Link href={href}>
          {t('browse.all')} <ArrowUpRight size={15} />
        </Link>
        <button
          aria-label={t('actions.previous') + ' ' + title}
          disabled={atStart}
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label={t('actions.next') + ' ' + title}
          disabled={atEnd}
          onClick={() => move(1)}
        >
          <ChevronRight />
        </button>
      </header>
      <div ref={row} className="av-strip">
        {!items.length && (
          <div className="av-missing">
            <Link href={href}>{t('search.unavailable')} ↗</Link>
          </div>
        )}
        {items.map((x, i) =>
          wide ? (
            <HomeNewsCard key={x.id} anime={x} eager={i < 4} />
          ) : (
            <Card key={x.id} anime={x} />
          )
        )}
      </div>
    </section>
  );
}
