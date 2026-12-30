'use client';
import { useState } from 'react';
import { Users } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { localizeGenreName } from '@/i18n/localize-genre';
import type { AnimeData } from '@/shared/types/animeDetailsTypes';
import type { AniListStats } from '../watch-list/useAniListStats';
import { picture } from './picture';
import { Synopsis } from './Synopsis';

export function TitleSummary({
  anime: a,
  title,
  community,
}: {
  anime: AnimeData;
  title: string;
  community?: AniListStats;
}) {
  const { t, i18n } = useTranslation('common');
  const [genres, showGenres] = useState(false);
  const info = a.animeInfo;
  const score =
    community?.averageScore == null ? null : community.averageScore / 10;
  return (
    <header className="av-summary">
      <div className="av-mobile-poster" style={picture(a.poster, 256)} />
      <div className="av-heading">
        <h1>{title}</h1>
        {community && (
          <div className="av-audience">
            <span className="av-score" title={t('watch.aniMembers')}>
              <Users size={14} />
              {t('watch.viewers', {
                number: (
                  community.WATCHING + community.COMPLETED
                ).toLocaleString(i18n.language),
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
      <Synopsis overview={info.Overview?.trim() ?? ''} />
    </header>
  );
}
