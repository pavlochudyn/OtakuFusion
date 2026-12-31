'use client';
import { TitleLink } from '@/components/ui/TitleLink';
import { Play } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { SlideArt } from '@/components/ui/SlideArt';
import { useHeroSlide } from '@/components/ui/useHeroSlide';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';

export type RankedAnime = AnimeInfo & { banner?: string | null };

/** The first five titles as a slideshow. */
export function Podium({ items }: { items: RankedAnime[] }) {
  const { t } = useTranslation('common');
  const { index, select } = useHeroSlide(Math.min(5, items.length));
  const x = items[index] ?? items[0];
  const background = items[index]?.banner || items[index]?.poster;
  if (!x) return null;
  return (
    <section className="av-podium">
      {background && <SlideArt key={background} priority src={background} />}
      <div>
        <article key={x.id} aria-live="polite" aria-atomic="true">
          <div className="rank-meta">
            <strong>#{index + 1}</strong>
            {x.tvInfo?.rating && <span>AniList {x.tvInfo.rating}</span>}
            <span>
              {[x.tvInfo?.showType, x.tvInfo?.releaseDate]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <h1>{x.title}</h1>
          <em>{x.japanese_title}</em>
          <p>{x.description}</p>
          <TitleLink href={'/watch/' + x.id}>
            <Play size={16} fill="currentColor" />
            {t('browse.watch')}
          </TitleLink>
        </article>
        <div key={'poster-' + x.id} className="way-poster">
          {x.poster && <SlideArt priority sizes="300px" src={x.poster} />}
        </div>
      </div>
      <nav>
        {items.slice(0, 5).map((a, i) => (
          <button
            key={a.id}
            aria-pressed={index === i}
            aria-label={a.title}
            onClick={() => select(i)}
          >
            <i aria-hidden="true" />
          </button>
        ))}
      </nav>
    </section>
  );
}
