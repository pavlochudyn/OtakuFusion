import type { TFunction } from 'i18next';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';

/** The line under a title, such as "Серіал · 2013 · 25 сер.". */
export function cardFacts(tv: AnimeInfo['tvInfo'], t: TFunction) {
  const minutes = tv?.duration?.match(/^(\d+)m$/)?.[1];
  return [
    tv?.showType && t('browse.' + tv.showType, { defaultValue: tv.showType }),
    tv?.releaseDate?.match(/\d{4}/)?.[0],
    tv?.episodeTotal && tv.showType !== 'MOVIE'
      ? t('search.ep', { number: tv.episodeTotal })
      : minutes
        ? t('search.min', { number: minutes })
        : tv?.duration,
  ]
    .filter(Boolean)
    .join(' · ');
}
