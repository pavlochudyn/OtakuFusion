'use client';
import { useState } from 'react';
import { Clapperboard, ImageIcon, Play } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { picture } from './picture';

/** Trailer and gallery. Images open over the page. */
export function TitleMedia({
  trailerId,
  images,
}: {
  trailerId?: string;
  images: (string | null | undefined)[];
}) {
  const { t } = useTranslation('common');
  const [trailer, showTrailer] = useState(false);
  const [frame, setFrame] = useState('');
  return (
    <>
      <div className="av-extras">
        <section className="av-card">
          <h2 className="av-title">{t('unified.trailer')}</h2>
          {trailerId ? (
            trailer ? (
              <iframe
                allowFullScreen
                allow="autoplay; encrypted-media"
                title={t('unified.trailer')}
                src={
                  'https://www.youtube-nocookie.com/embed/' +
                  trailerId +
                  '?autoplay=1'
                }
              />
            ) : (
              <button
                className="av-teaser"
                onClick={() => showTrailer(true)}
                aria-label={t('unified.trailer')}
                style={picture(
                  'https://i.ytimg.com/vi/' + trailerId + '/hqdefault.jpg',
                  480
                )}
              >
                <Play fill="white" />
              </button>
            )
          ) : (
            <div className="av-empty">
              <Clapperboard />
              <small>{t('unified.soon')}</small>
            </div>
          )}
        </section>
        <section className="av-card">
          <h2 className="av-title">{t('unified.gallery')}</h2>
          <div className="av-gallery">
            {[...new Set(images)]
              .filter((x): x is string => !!x)
              .slice(0, 4)
              .map((src, i) => (
                <button
                  key={src}
                  style={picture(src, 256)}
                  aria-label={t('unified.gallery') + ' ' + (i + 1)}
                  onClick={() => setFrame(src)}
                />
              ))}
          </div>
        </section>
      </div>
      {frame && (
        <button
          className="av-lightbox"
          aria-label={t('unified.close')}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setFrame('');
          }}
          onClick={() => setFrame('')}
          style={picture(frame, 960)}
        >
          <ImageIcon /> ×
        </button>
      )}
    </>
  );
}
