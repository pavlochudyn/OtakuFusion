import { WEBSITE_NAME } from '@/config/website';
import type { AnimeData } from '@/shared/types/animeDetailsTypes';
import { useEffect } from 'react';
import { useTranslation } from '@/i18n/useTranslation';

export function useWatchPageDocumentTitle(
  animeInfo: AnimeData | null,
  animeId: string
) {
  const { t, i18n } = useTranslation('common');
  const uk = i18n.language.startsWith('uk');

  useEffect(() => {
    if (animeInfo) {
      document.title = t('watch.documentTitle', {
        title: (uk && animeInfo.titleUk) || animeInfo.title,
        site: WEBSITE_NAME,
      });
    }
  }, [animeId, animeInfo, t, uk]);
}
