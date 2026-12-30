'use client';
import { Play, Users } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import type { AnimeData } from '@/shared/types/animeDetailsTypes';
import { WatchList } from '../watch-list/WatchList';
import { WatchSeriesSaveButton } from '../watch-series/WatchSeriesSaveButton';
import { picture } from './picture';

/** Poster, facts, bookmark and list status of the opened title. */
export function TitleDetails({
  anime: a,
  animeId,
  title,
  episodeCount,
}: {
  anime: AnimeData;
  animeId: string;
  title: string;
  episodeCount?: number;
}) {
  const { t } = useTranslation('common');
  const info = a.animeInfo;
  const facts = [
    [t('unified.year'), info.Premiered || info.Aired],
    [t('unified.format'), a.showType],
    [
      t('unified.status'),
      info.Status &&
        t('watch.statusNames.' + info.Status, { defaultValue: info.Status }),
    ],
    [t('watch.episodes'), info.tvInfo?.episodeTotal || episodeCount],
    [t('unified.duration'), info.Duration],
    [t('unified.studio'), info.Studios?.join(', ')],
  ];
  return (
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
          {t('unified.watch')}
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
        {t('unified.together')}
        <small>{t('unified.soon')}</small>
      </div>
    </section>
  );
}
