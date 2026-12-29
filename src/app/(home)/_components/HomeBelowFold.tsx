'use client';
import { Suspense, use, useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useHeroSlide } from '@/components/ui/useHeroSlide';
import { SlideArt } from '@/components/ui/SlideArt';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import type { HomeFeeds } from '@/server/home';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { ContinueWatchingSection } from '@/components/ContinueWatchingSection/ContinueWatchingSection';
import { Card } from '@/components/Card/Card';
import { displayCatalogTitle } from '@/i18n/catalog-title';
import { localizeGenreName } from '@/i18n/localize-genre';
import { HomePanels } from './HomePanels';
import './Home.scss';

function Shelf({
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
  const row = useRef<HTMLDivElement>(null);
  const { t } = useTranslation('common');
  const [edges, setEdges] = useState([true, false]);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    function sync() {
      if (el)
        setEdges([
          el.scrollLeft < 2,
          el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
        ]);
    }
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    el.addEventListener('scroll', sync);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', sync);
    };
  }, [items]);
  function move(dir: number) {
    const el = row.current;
    if (el)
      el.scrollBy({
        left: dir * el.clientWidth,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
  }
  return (
    <section className={wide ? 'av-shelf wide' : 'av-shelf'}>
      <header>
        <h2>{title}</h2>
        <Link href={href}>
          {t('browse.all')} <ArrowUpRight size={15} />
        </Link>
        <button
          aria-label={t('actions.previous') + ' ' + title}
          disabled={edges[0]}
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label={t('actions.next') + ' ' + title}
          disabled={edges[1]}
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
        {items.map((x) =>
          wide ? (
            <Link key={x.id} className="av-news" href={'/watch/' + x.id}>
              {x.poster && (
                <Image
                  src={x.poster}
                  width={132}
                  height={198}
                  alt=""
                  unoptimized
                />
              )}
              <div>
                <b>{x.title}</b>
                <small>
                  {[
                    x.tvInfo?.showType,
                    x.tvInfo?.releaseDate,
                    x.tvInfo?.episodeTotal && x.tvInfo.episodeTotal + ' ep',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                <small>
                  {x.genres
                    ?.slice(0, 2)
                    .map((g) => localizeGenreName(g, t))
                    .join(' · ')}
                </small>
                <strong>
                  {x.tvInfo?.rating ? '★ ' + x.tvInfo.rating : ''}
                  {x.teams?.length ? ' · UA' : ''}
                </strong>
              </div>
            </Link>
          ) : (
            <Card key={x.id} anime={x} />
          )
        )}
      </div>
    </section>
  );
}

type Props = { feeds: HomeFeeds };
function Hero({ feeds }: Props) {
  const data = use(feeds.featured);
  const { t } = useTranslation('common');

  const slides = data.spotlights.slice(0, 6);
  const { index, selected, select, leaving } = useHeroSlide(slides.length);
  const background = slides[selected]?.heroImageUrl || slides[selected]?.poster;
  const x = slides[index] ?? slides[0];
  if (!x)
    return (
      <section className="av-feature av-missing">
        <Link href="/anime">{t('browse.all')} ↗</Link>
      </section>
    );
  return (
    <section
      className="av-feature"
      data-leaving={leaving}
      aria-label={t('browse.featured')}
    >
      {background && <SlideArt priority src={background} />}
      <div className="av-stage">
        <Link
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
        </Link>
        <div className="av-picks">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              aria-label={slide.title}
              aria-pressed={i === selected}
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
function Posters({ source }: { source: HomeFeeds['movies'] }) {
  const list = use(source);
  return (
    <span>
      {list.map((x) => (
        <Image
          unoptimized
          key={x.id}
          src={x.poster}
          width={90}
          height={135}
          alt=""
        />
      ))}
    </span>
  );
}
function Row({
  source,
  ...props
}: {
  source: HomeFeeds['topAiring'] | HomeFeeds['featured'];
  title: string;
  href: string;
  wide?: boolean;
}) {
  const data = use<Awaited<typeof source>>(source);
  return (
    <Shelf {...props} items={Array.isArray(data) ? data : data.trending} />
  );
}
function Reserve({ wide = false }: { wide?: boolean }) {
  return (
    <div aria-hidden className={wide ? 'av-shelf wide' : 'av-shelf'}>
      <header />
      <div className="av-strip">
        {Array.from({ length: wide ? 4 : 8 }, (_, i) => (
          <div className="av-reserve" key={i} />
        ))}
      </div>
    </div>
  );
}
export function HomeBelowFold({ feeds }: Props) {
  const { t } = useTranslation('common');
  return (
    <div className="av-home">
      <Suspense fallback={<div className="av-feature" aria-busy />}>
        <Hero feeds={feeds} />
      </Suspense>
      <div className="av-feed">
        <Suspense fallback={<Reserve wide />}>
          <Row
            wide
            title={t('nav.new')}
            source={feeds.topAiring}
            href="/anime?status=RELEASING&sort=START_DATE_DESC"
          />
        </Suspense>
        <ContinueWatchingSection />
        <HomePanels source={feeds.featured} />
        <Suspense fallback={<Reserve />}>
          <Row
            title={t('nav.upcoming')}
            source={feeds.latestEpisode}
            href="/anime?status=NOT_YET_RELEASED"
          />
        </Suspense>
        <Suspense fallback={<Reserve />}>
          <Row
            title={t('browse.TRENDING_DESC')}
            source={feeds.featured}
            href="/anime?sort=TRENDING_DESC"
          />
        </Suspense>
        <Suspense fallback={<Reserve />}>
          <Row
            title={t('browse.ua')}
            source={feeds.ukrainian}
            href="/anime?uk=true"
          />
        </Suspense>
        <section className="av-stacks">
          <h2>{t('audit.collections')}</h2>
          <div>
            {[
              {
                title: t('nav.top'),
                list: feeds.ranked,
                href: '/discover/top',
              },
              {
                title: t('nav.movies'),
                list: feeds.movies,
                href: '/anime?format=MOVIE',
              },
              {
                title: t('home.latestCompleted'),
                list: feeds.latestCompleted,
                href: '/anime?sort=END_DATE_DESC&status=FINISHED',
              },
              {
                title: t('browse.FAVOURITES_DESC'),
                list: feeds.mostFavorite,
                href: '/anime?sort=FAVOURITES_DESC',
              },
            ].map(({ title, list, href }) => (
              <Link href={href} key={href}>
                <Suspense fallback={<span />}>
                  <Posters source={list} />
                </Suspense>{' '}
                {title} ↗
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
