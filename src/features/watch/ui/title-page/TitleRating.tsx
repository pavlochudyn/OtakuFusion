'use client';
import { Star } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';

export function TitleRating({
  score,
  ratings,
}: {
  score: number;
  ratings?: number | null;
}) {
  const { t, i18n } = useTranslation('common');
  return (
    <section className="av-card av-strip">
      <h2 className="av-label">{t('watch.aniRating')}</h2>
      <div className="av-stars" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i}>
            <Star size={17} fill="currentColor" />
            <Star
              size={17}
              fill="currentColor"
              style={{
                clipPath:
                  'inset(0 ' +
                  (100 -
                    Math.round(Math.min(1, Math.max(0, score - i)) * 100)) +
                  '% 0 0)',
              }}
            />
          </span>
        ))}
      </div>
      <small>
        <b>{score.toFixed(1)} / 10</b>
        {ratings != null &&
          ' · ' +
            t('watch.ratings', {
              number: ratings.toLocaleString(i18n.language),
            })}
      </small>
    </section>
  );
}
