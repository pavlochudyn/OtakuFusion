'use client';

import { memo, useMemo, useState } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import Link from 'next/link';
import Image from 'next/image';
import { thumbnailUrl, LIST_THUMBNAIL_RES } from '@/shared/utils/thumbnail-url';
import { Play } from 'lucide-react';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { localizeGenreName } from '@/i18n/localize-genre';
import { displayCatalogTitle } from '@/i18n/catalog-title';
import { FavoriteBookmark } from './FavoriteBookmark';
import { useCardProgress } from './useCardProgress';
import './Card.scss';

interface CardProps {
  anime: AnimeInfo;
  posterSizes?: string;
  posterQuality?: number;
  priority?: boolean;
  posterEager?: boolean;
}

export const Card = memo(function Card({
  anime,
  posterSizes,
  posterQuality = 75,
  priority = false,
  posterEager = false,
}: CardProps) {
  const { t } = useTranslation('common');
  const catalogTitle = displayCatalogTitle(anime);
  const fallbackPosterSrc =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='900' viewBox='0 0 600 900'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%23111827'/%3E%3Cstop offset='55%25' stop-color='%230b1220'/%3E%3Cstop offset='100%25' stop-color='%2303070d'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='900' fill='url(%23g)'/%3E%3Ccircle cx='300' cy='410' r='118' fill='none' stroke='%23334155' stroke-width='20'/%3E%3Cpath d='M165 700c33-92 102-137 135-137s102 45 135 137' fill='none' stroke='%23334155' stroke-width='20' stroke-linecap='round'/%3E%3C/svg%3E";
  const resolvedPosterSrc = useMemo(() => {
    if (!anime.poster) return fallbackPosterSrc;
    const src = thumbnailUrl(anime.poster, LIST_THUMBNAIL_RES).trim();
    return src || fallbackPosterSrc;
  }, [anime.poster]);
  const [posterSrc, setPosterSrc] = useState(resolvedPosterSrc);

  const [previousPoster, rememberPoster] = useState(resolvedPosterSrc);
  if (previousPoster !== resolvedPosterSrc) {
    rememberPoster(resolvedPosterSrc);
    setPosterSrc(resolvedPosterSrc);
  }

  const [intent, preload] = useState(false);
  const tv = anime.tvInfo;

  const progress = useCardProgress(anime.id);
  const score = tv?.rating?.split('/')[0];
  const year = tv?.releaseDate?.match(/\d{4}/)?.[0];
  return (
    <article className="av-tile">
      <Link
        key={anime.id}
        prefetch={intent}
        onMouseEnter={() => preload(true)}
        onFocus={() => preload(true)}
        onTouchStart={() => preload(true)}
        href={'/watch/' + anime.id}
        aria-label={t('watch.watchTitle', { title: catalogTitle })}
      >
        <span className="av-cover">
          <Image
            key={posterSrc}
            src={posterSrc}
            onLoad={({ currentTarget: img }) => {
              img.dataset.ready = priority ? 'instant' : 'true';
            }}
            alt=""
            width={240}
            height={360}
            sizes={posterSizes}
            quality={posterQuality}
            priority={priority}
            loading={priority ? undefined : posterEager ? 'eager' : undefined}
            onError={() => setPosterSrc(fallbackPosterSrc)}
          />
          {score && (
            <span className="av-score">
              <span className="av-anilist">AniList</span>
              {score}
            </span>
          )}
          {!!anime.teams?.length && (
            <span className="av-ua" title={anime.teams.join(', ')}>
              UA
            </span>
          )}
          <span className="av-detail">
            <Play size={22} fill="currentColor" />
            <b>{anime.genres
                ?.slice(0, 2)
                .map((genre) => localizeGenreName(genre, t))
                .join(' · ')}</b>
            <span>{anime.description || anime.japanese_title}</span>
          </span>
          {progress > 0 && (
            <span className="av-progress">
              <i style={{ width: progress + '%' }} />
            </span>
          )}
        </span>
        <h3>{catalogTitle}</h3>
        <small>
          {[
            tv?.showType,
            year,
            tv?.episodeTotal && tv.showType !== 'MOVIE'
              ? tv.episodeTotal + ' ep'
              : tv?.duration,
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </Link>
      <FavoriteBookmark
        anime={anime}
        variant="square"
        buttonClassName="av-save"
      />
    </article>
  );
});
