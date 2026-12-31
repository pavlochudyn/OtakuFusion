'use client';
import { use } from 'react';
import Link from 'next/link';
import { TitleLink } from '@/components/ui/TitleLink';
import { useTranslation } from '@/i18n/useTranslation';
import { SlideArt } from '@/components/ui/SlideArt';
import { useHeroSlide } from '@/components/ui/useHeroSlide';
import { displayCatalogTitle } from '@/i18n/catalog-title';
import { localizeGenreName } from '@/i18n/localize-genre';
import type { HomeFeeds } from '@/server/home';

export function HomeHero({ feeds }: { feeds: HomeFeeds }) {
  const data = use(feeds.featured);
  const { t } = useTranslation('common');

  const slides = data.spotlights.slice(0, 6);
  const { index, select } = useHeroSlide(slides.length);
  const background = slides[index]?.heroImageUrl || slides[index]?.poster;
  const x = slides[index] ?? slides[0];
  if (!x)
    return (
      <section className="av-feature av-missing">
        <Link href="/anime">{t('browse.all')} ↗</Link>
      </section>
    );
  return (
    <section className="av-feature" aria-label={t('browse.featured')}>
      {background && <SlideArt key={background} priority src={background} />}
      <div className="av-stage">
        <TitleLink
          key={x.id}
          className="av-copy"
          aria-live="polite"
          href={'/watch/' + x.id}
        >
          <small>
            {x.japanese_title !== x.title
              ? x.japanese_title
              : t('browse.featured')}
          </small>
          <h1>{displayCatalogTitle(x)}</h1>
          <div>
            {x.genres?.slice(0, 3).map((g) => (
              <span key={g}>{localizeGenreName(g, t)}</span>
            ))}
            {!!x.scorePercent && <span>★ {x.scorePercent / 10}</span>}
          </div>
        </TitleLink>
        <div className="av-picks">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              aria-label={slide.title}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              <i />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
