'use client';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import type { AnimeData } from '@/shared/types/animeDetailsTypes';
import { watchSeriesPath } from '@/shared/utils/watch-routes';
import { picture } from './picture';

export function TitleRecommendations({
  items,
}: {
  items: AnimeData['recommended_data'];
}) {
  const { t } = useTranslation('common');
  return (
    <section className="av-card">
      <h2 className="av-title">{t('watch.recommended')}</h2>
      <div className="av-recs">
        {items.slice(0, 6).map((x) => (
          <Link key={x.id} href={watchSeriesPath(x.id)}>
            <i style={picture(x.poster, 128)} />
            {x.title}
          </Link>
        ))}
      </div>
    </section>
  );
}
