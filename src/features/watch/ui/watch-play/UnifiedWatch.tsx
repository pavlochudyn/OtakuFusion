'use client';
import { motionEnabled } from '@/components/ui/motionPreference';
import { WatchList, useAniListStats } from '../../WatchList';
import { StudioLogo } from '@/components/ui/StudioLogo';
import { ErrorState } from '@/components/ui/states/ErrorState';

import { Discussion } from '@/features/community/Discussion';
import { groupDubs, dubKey } from '../../lib/dub-groups';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import {
  Star,
  Users,
  ChevronRight,
  Play,
  ImageIcon,
  ArrowUpRight,
  Clapperboard,
  Check,
} from 'lucide-react';
import { useWatchPlay } from './WatchPlayProvider';
import { WatchPlayShell } from './WatchPlayShell';
import { WatchSeriesSaveButton } from '../watch-series/WatchSeriesSaveButton';
import { useWatchSpotlightArtwork } from '../../hooks/useWatchSpotlightArtwork';
import { findWatchEpisode } from '../../lib/watch-play-episode-utils';
import { watchSeriesPath } from '@/shared/utils/watch-routes';
import { localizeGenreName } from '@/i18n/localize-genre';
import { RemoteImage } from '@/components/ui/RemoteImage';
import {
  BANNER_SIZES,
  backgroundImageUrl,
} from '@/shared/utils/optimizable-image';
import './UnifiedWatch.scss';

const picture = (url: string | null | undefined, width: number) =>
  url?.startsWith('https://')
    ? {
        backgroundImage:
          'url(' + JSON.stringify(backgroundImageUrl(url, width)) + ')',
      }
    : {};
export function UnifiedWatch({ autoStart }: { autoStart: boolean }) {
  const { watch, animeId } = useWatchPlay();
  const a = watch.animeInfo;
  const { data: art } = useWatchSpotlightArtwork(a);
  const { t, i18n } = useTranslation('common');
  const [genres, showGenres] = useState(false);
  const { data: community } = useAniListStats(animeId);
  const [trailer, showTrailer] = useState(false);
  const [frame, setFrame] = useState('');
  const l = (key: string) => t('unified.' + key);
  const uk = i18n.language.startsWith('uk');
  if (!a)
    return watch.error ? (
      <ErrorState
        fullPage
        title={t('watch.titleLoadError')}
        message={t('watch.titleLoadHint')}
        onRetry={() => window.location.reload()}
      />
    ) : (
      <div className="av-watch" aria-busy="true">
        <div className="av-sky" />
      </div>
    );
  const info = a.animeInfo;
  const title = (uk && a.titleUk) || a.title;
  const bg = a.backdrop || a.poster;
  const facts = [
    [l('year'), info.Premiered || info.Aired],
    [l('format'), a.showType],
    [
      l('status'),
      info.Status &&
        t('watch.statusNames.' + info.Status, { defaultValue: info.Status }),
    ],
    [t('watch.episodes'), info.tvInfo?.episodeTotal || watch.episodes?.length],
    [l('duration'), info.Duration],
    [l('studio'), info.Studios?.join(', ')],
  ];
  const options =
    findWatchEpisode(watch.episodes, watch.episodeId)?.dubOptions ?? [];
  const teams = options.length
    ? groupDubs(options).map((g) => g.name)
    : [
        ...new Map(
          (a.teams ?? []).map((name) => [dubKey(name), name])
        ).values(),
      ];
  const seasons = a.related_data.filter((x) =>
    a.seasonIds?.includes(x.data_id)
  );
  const related = a.related_data.filter(
    (x) => !a.seasonIds?.includes(x.data_id)
  );
  const score =
    community?.averageScore == null ? null : community.averageScore / 10;
  const viewers = community ? community.WATCHING + community.COMPLETED : null;
  const soon = <small>{l('soon')}</small>;
  const overview = info.Overview?.trim() ?? '';
  return (
    <article className="av-watch">
      <div className="av-sky">
        {bg?.startsWith('https://') && (
          <RemoteImage
            src={bg}
            alt=""
            fill
            priority
            sizes={BANNER_SIZES}
          />
        )}
      </div>
      <div className="av-wrap">
        <nav className="av-crumb">
          <Link href="/">Aniway</Link>
          <ChevronRight />
          <Link href="/anime">{l('anime')}</Link>
          <ChevronRight />
          <span>{title}</span>
        </nav>
        <div className="av-grid">
          <div className="av-rail">
            <section className="av-card av-details">
              <div
                role="img"
                aria-label={title}
                className="av-cover"
                style={picture(a.poster, 256)}
              />
              <div className="av-facts">
                {facts.map(([k, v]) =>
                  v ? (
                    <div key={k}>
                      <span>{k}</span>
                      <b>{v}</b>
                    </div>
                  ) : null
                )}
              </div>
              <div className="av-actions">
                <a href="#player">
                  <Play size={16} fill="currentColor" />
                  {l('watch')}
                </a>
                <WatchSeriesSaveButton
                  anime={{
                    id: a.id,
                    data_id: a.data_id,
                    title: a.title,
                    japanese_title: a.japanese_title,
                    poster: a.poster,
                    tvInfo: info.tvInfo,
                    genres: info.Genres,
                    adultContent: a.adultContent,
                  }}
                />
              </div>
              <WatchList key={animeId} animeId={String(animeId)} />
              <div className="av-disabled">
                <Users size={16} />
                {l('together')}
                {soon}
              </div>
            </section>
            {seasons.length > 0 && (
              <section className="av-card">
                <h2 className="av-title">
                  {l('seasons')} <small>{seasons.length + 1}</small>
                </h2>
                {[a, ...seasons].map((x) => (
                  <Link
                    className="av-season"
                    key={x.id}
                    aria-current={x.id === a.id ? 'page' : undefined}
                    href={watchSeriesPath(x.id)}
                  >
                    <i style={picture(x.poster, 128)} />
                    <span>{x.title}</span>
                  </Link>
                ))}
              </section>
            )}
            {!!a.characters?.length && (
              <section className="av-card">
                <h2 className="av-title">{l('cast')}</h2>
                <div className="av-cast">
                  {a.characters.map((c) => (
                    <div key={c.name}>
                      <i style={picture(c.image, 96)} />
                      {c.name}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {!!related.length && (
              <section className="av-card">
                <h2 className="av-title">{l('related')}</h2>
                {related.slice(0, 4).map((x) => (
                  <Link
                    key={x.id}
                    className="av-season"
                    href={watchSeriesPath(x.id)}
                  >
                    <i style={picture(x.poster, 128)} />
                    <span>{x.title}</span>
                  </Link>
                ))}
              </section>
            )}
          </div>
          <div className="av-core">
            <header className="av-summary">
              <div className="av-mobile-poster" style={picture(a.poster, 256)} />
              <div className="av-heading">
                <h1>{title}</h1>
                {community && (
                  <div className="av-audience">
                    <span
                      className="av-score"
                      title={t('watch.aniMembers')}
                    >
                      <Users size={14} />
                      {t('watch.viewers', {
                        number: viewers?.toLocaleString(i18n.language),
                      })}
                    </span>
                    {score != null && (
                      <span className="av-score">
                        AniList <b>{score.toFixed(1)}</b>
                      </span>
                    )}
                  </div>
                )}
              </div>
              <p className="av-alt">
                {[...new Set([a.title, a.romaji_title, a.japanese_title])]
                  .filter((s) => s && s !== title)
                  .join('  ·  ')}
              </p>
              <div className="av-genres">
                {info.Genres.slice(0, genres ? undefined : 3).map((g) => (
                  <span key={g}>{localizeGenreName(g, t)}</span>
                ))}
                {info.Genres.length > 3 && (
                  <button type="button" onClick={() => showGenres(!genres)}>
                    {genres ? '−' : '+' + (info.Genres.length - 3)}
                  </button>
                )}
              </div>
              <Synopsis key={animeId} overview={overview} />
            </header>
            <div id="player">
              <WatchPlayShell
                key={animeId}
                art={a.backdrop || art?.heroImageUrl || a.poster}
                autoStart={autoStart}
              />
            </div>
            {score != null && (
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
                              Math.round(
                                Math.min(1, Math.max(0, score - i)) * 100
                              )) +
                            '% 0 0)',
                        }}
                      />
                    </span>
                  ))}
                </div>
                <small>
                  <b>{score.toFixed(1)} / 10</b>
                  {community?.ratings != null &&
                    ' · ' +
                      t('watch.ratings', {
                        number: community.ratings.toLocaleString(i18n.language),
                      })}
                </small>
              </section>
            )}
            {!!teams.length && (
              <section className="av-card av-strip">
                <h2 className="av-label">
                  <Link href="/teams">
                    {options.length ? t('watch.dubTeam') : l('credits')} ↗
                  </Link>
                </h2>
                <div className="av-voices">
                  {teams.map((name) => {
                    const matches = options.filter(
                      (o) => dubKey(o.team) === dubKey(name)
                    );
                    const chosen =
                      watch.playbackAudio === 'uk' &&
                      matches.some((o) => o.token === watch.selectedDubToken);
                    return (
                      <span className="av-team-chip" key={name}>
                        <button
                          disabled={!matches.length}
                          aria-pressed={chosen}
                          onClick={() => watch.selectDub(matches[0].token)}
                        >
                          <StudioLogo name={name} size={21} />
                          {chosen && <Check size={13} />}
                          {name}
                        </button>
                        <Link
                          aria-label={t('nav.teams') + ' · ' + name}
                          href={'/teams?team=' + encodeURIComponent(name)}
                        >
                          <ArrowUpRight size={14} />
                        </Link>
                      </span>
                    );
                  })}
                </div>
              </section>
            )}
            <div className="av-extras">
              <section className="av-card">
                <h2 className="av-title">{l('trailer')}</h2>
                {a.trailerId ? (
                  trailer ? (
                    <iframe
                      allowFullScreen
                      allow="autoplay; encrypted-media"
                      title={l('trailer')}
                      src={
                        'https://www.youtube-nocookie.com/embed/' +
                        a.trailerId +
                        '?autoplay=1'
                      }
                    />
                  ) : (
                    <button
                      className="av-teaser"
                      onClick={() => showTrailer(true)}
                      aria-label={l('trailer')}
                      style={picture(
                        'https://i.ytimg.com/vi/' +
                          a.trailerId +
                          '/hqdefault.jpg',
                        480
                      )}
                    >
                      <Play fill="white" />
                    </button>
                  )
                ) : (
                  <div className="av-empty">
                    <Clapperboard />
                    {soon}
                  </div>
                )}
              </section>
              <section className="av-card">
                <h2 className="av-title">{l('gallery')}</h2>
                <div className="av-gallery">
                  {[
                    ...new Set([
                      bg,
                      art?.heroImageUrl,
                      ...(a.frames ?? []),
                      a.poster,
                    ]),
                  ]
                    .filter((x): x is string => !!x)
                    .slice(0, 4)
                    .map((src, i) => (
                      <button
                        key={src}
                        style={picture(src, 256)}
                        aria-label={l('gallery') + ' ' + (i + 1)}
                        onClick={() => setFrame(src)}
                      />
                    ))}
                </div>
              </section>
            </div>
            {frame && (
              <button
                className="av-lightbox"
                aria-label={l('close')}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setFrame('');
                }}
                onClick={() => setFrame('')}
                style={picture(frame, 960)}
              >
                <ImageIcon /> ×
              </button>
            )}
            {!!a.recommended_data.length && (
              <section className="av-card">
                <h2 className="av-title">{t('watch.recommended')}</h2>
                <div className="av-recs">
                  {a.recommended_data.slice(0, 6).map((x) => (
                    <Link key={x.id} href={watchSeriesPath(x.id)}>
                      <i style={picture(x.poster, 128)} />
                      {x.title}
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <Discussion key={animeId} animeId={String(animeId)} />
          </div>
        </div>
      </div>
    </article>
  );
}

function Synopsis({ overview }: { overview: string }) {
  const { t } = useTranslation('common');
  const [expanded, expand] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const height = useRef<number | null>(null);

  function toggle() {
    height.current = box.current?.getBoundingClientRect().height ?? null;
    expand(!expanded);
  }
  useLayoutEffect(() => {
    const el = box.current,
      from = height.current;
    height.current = null;
    if (!el || from === null || !el.animate || !motionEnabled()) return;
    const to = el.getBoundingClientRect().height;
    const current = el.animate(
      [
        { height: from + 'px', overflow: 'clip' },
        { height: to + 'px', overflow: 'clip' },
      ],
      { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
    );

    return () => current.cancel();
  }, [expanded]);
  const more = overview.length > 650;
  const preview = overview
    .slice(0, 620)
    .replace(/\s+\S*$/, '')
    .trimEnd();
  return (
    <div ref={box} className="av-desc">
      {more && !expanded ? preview + '…' : overview}
      {more && (
        <button type="button" aria-expanded={expanded} onClick={toggle}>
          {t(expanded ? 'watch.fewerDetails' : 'watch.moreDetails')}
        </button>
      )}
    </div>
  );
}
