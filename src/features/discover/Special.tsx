'use client';
import { ErrorState } from '@/components/ui/states/ErrorState';
import { getKyivScheduleDateString } from '@/lib/schedule/schedule-timezone';
import {
  Suspense,
  useEffect,
  use,
  useState,
  useLayoutEffect,
  useRef,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionEnabled } from '@/components/ui/motionPreference';
import { useTranslation } from '@/i18n/useTranslation';
import Link from 'next/link';
import { useHeroSlide } from '@/components/ui/useHeroSlide';
import { SlideArt } from '@/components/ui/SlideArt';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { CalendarDays, Play, ChevronRight, ChevronLeft } from 'lucide-react';
import { useScheduleQuery } from '@/hooks/queries';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { Card } from '@/features/catalog/ui/Card/Card';
import './Special.scss';
export function Dates({ today }: { today: string }) {
  const { t, i18n } = useTranslation('common');
  // The ISR snapshot may have been rendered before Kyiv midnight.
  const [base, setBase] = useState(today);
  useEffect(() => {
    const refresh = () => setBase(getKyivScheduleDateString());
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const [offset, choose] = useState(0);
  const date = (n: number) =>
    new Date(Date.parse(base + 'T12:00:00Z') + n * 86400000);
  const day = date(offset).toISOString().slice(0, 10);
  const {
    data,
    displayed,
    warm,
    refetch,
    isError,
    isPending,
    isPlaceholderData,
  } = useScheduleQuery(day);
  const first = Math.floor(offset / 15) * 15;
  const animate = useMotionEnabled();
  const results = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  useLayoutEffect(() => {
    const box = results.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.height;
      const previous = height.current;
      height.current = next;
      if (animate && previous && previous !== next) {
        box.animate([{ height: previous + 'px' }, { height: next + 'px' }], {
          duration: 260,
          easing: 'ease-out',
        });
      }
    });
    const grid = box.firstElementChild;
    if (grid) observer.observe(grid);
    return () => observer.disconnect();
  }, [animate]);
  const rail = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = rail.current;
    const active = row?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({
      left: active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2,
      behavior: animate ? 'smooth' : 'instant',
    });
  }, [offset, animate]);
  return (
    <section className="av-dates">
      <h1>{t('nav.schedule')}</h1>
      <p>
        {date(offset).toLocaleDateString(i18n.language, {
          dateStyle: 'long',
          timeZone: 'UTC',
        })}{' '}
        · Europe/Kyiv
      </p>
      <div className="days">
        <button
          aria-label={t('actions.previous')}
          onClick={() => choose(offset - 15)}
        >
          <ChevronLeft />
        </button>
        <div className="rail" ref={rail}>
          {Array.from({ length: 15 }, (_, i) => {
            const n = first + i,
              d = date(n);
            return (
              <button
                key={n}
                aria-current={n === 0 ? 'date' : undefined}
                aria-label={d.toLocaleDateString(i18n.language, {
                  dateStyle: 'full',
                  timeZone: 'UTC',
                })}
                aria-pressed={offset === n}
                onClick={() => choose(n)}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'touch')
                    void warm(d.toISOString().slice(0, 10));
                }}
                onFocus={() => void warm(d.toISOString().slice(0, 10))}
              >
                <small>
                  {d.toLocaleDateString(i18n.language, {
                    weekday: 'short',
                    timeZone: 'UTC',
                  })}
                </small>
                {d.getUTCDate()}
              </button>
            );
          })}
        </div>
        <button
          aria-label={t('actions.next')}
          onClick={() => choose(offset + 15)}
        >
          <ChevronRight />
        </button>
      </div>
      <div
        ref={results}
        className="schedule-results"
        aria-busy={isPlaceholderData || isPending}
      >
        <div className="schedule-stack">
          <AnimatePresence mode="wait">
            {!isPending && (
              <motion.div
                key={isError ? 'error' : displayed}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, pointerEvents: 'none' }}
                transition={{ duration: animate ? 0.18 : 0, ease: 'easeInOut' }}
              >
                {isError ? (
                  <ErrorState
                    message={t('schedule.loadError')}
                    onRetry={() => void refetch()}
                  />
                ) : !data?.length ? (
                  <div className="schedule-empty" role="status">
                    <CalendarDays size={20} aria-hidden />
                    <div>
                      <strong>
                        {t(
                          displayed === base
                            ? 'schedule.emptyToday'
                            : 'schedule.empty'
                        )}
                      </strong>
                      <small>{t('schedule.emptyHint')}</small>
                    </div>
                  </div>
                ) : (
                  <div
                    className="events"
                    aria-busy={isPlaceholderData}
                    inert={isPlaceholderData}
                  >
                    {data.map((e, i) => (
                      <Link
                        key={e.releaseDate + e.id + '-' + e.episode_no}
                        href={'/watch/' + e.id}
                      >
                        {e.poster && (
                          <RemoteImage
                            src={e.poster}
                            loading={i < 4 ? 'eager' : 'lazy'}
                            alt=""
                            width={45}
                            height={61}
                          />
                        )}
                        <div>
                          <b>{e.title}</b>
                          <small>
                            <span>
                              {t('watch.epShort', { number: e.episode_no })}
                            </span>
                            <time>{e.time.slice(0, 5)}</time>
                          </small>
                        </div>
                        <ChevronRight size={14} />
                      </Link>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
export function Special({
  failed,
  top,
  extra,
  items,
}: {
  failed: boolean;
  top: boolean;
  extra?: Promise<AnimeInfo[] | null>;
  items: (AnimeInfo & { banner?: string | null })[];
}) {
  const { t } = useTranslation('common');
  const { index, select } = useHeroSlide(Math.min(5, items.length));
  const background = items[index]?.banner || items[index]?.poster;
  const x = items[index] ?? items[0];
  if (top && failed && !items.length) return <ErrorState fullPage />;
  return (
    <>
      {top && x ? (
        <section className="av-podium">
          {background && (
            <SlideArt key={background} priority src={background} />
          )}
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
              <Link href={'/watch/' + x.id}>
                <Play size={16} fill="currentColor" />
                {t('browse.watch')}
              </Link>
            </article>
            <aside key={'poster-' + x.id} className="way-poster">
              {x.poster && <SlideArt priority sizes="300px" src={x.poster} />}
            </aside>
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
      ) : null}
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

type Tail = { first: number; extra: Promise<AnimeInfo[] | null> };
function Total({ first, extra }: Tail) {
  return <> · {first + (use(extra)?.length ?? 0)}</>;
}
function ExtraCards({ first, extra }: Tail) {
  const items = use(extra);
  return items ? (
    <RankedCards items={items} top offset={first} />
  ) : (
    <ErrorState />
  );
}
function RankedCards({
  items,
  top,
  offset = 0,
}: {
  items: AnimeInfo[];
  top: boolean;
  offset?: number;
}) {
  return (
    <>
      {items.map((a, i) => (
        <div key={a.id}>
          {top && <b>#{offset + i + 1}</b>}
          <Card anime={a} posterEager={offset + i < 7} />
        </div>
      ))}
    </>
  );
}
function Slots() {
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} aria-hidden className="way-placeholder way-bone" />
      ))}
    </>
  );
}
export function RankingPlaceholder({ top }: { top: boolean }) {
  const { t } = useTranslation('common');
  return (
    <>
      {top && (
        <section aria-hidden className="av-podium">
          <div>
            <article className="rank-bones">
              <i className="way-bone" />
              <i className="way-bone" />
              <i className="way-bone" />
              <i className="way-bone" />
            </article>
            <aside className="way-poster way-bone" />
          </div>
          <nav>
            <i style={{ height: 40 }} />
          </nav>
        </section>
      )}
      <section className="av-ranking" aria-busy="true">
        <header>
          <h2>{t(top ? 'nav.top' : 'home.topAiring')}</h2>
        </header>
        <div>
          <Slots />
        </div>
      </section>
    </>
  );
}
