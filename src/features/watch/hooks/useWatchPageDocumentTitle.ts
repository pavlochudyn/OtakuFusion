import { WEBSITE_NAME } from '@/config/website';
import type { AnimeData } from '@/shared/types/animeDetailsTypes';
import { useEffect } from 'react';
import { useTranslation } from '@/i18n/useTranslation';

export function useWatchPageDocumentTitle(
  animeInfo: AnimeData | null,
  animeId: string
) {
  const { t } = useTranslation('common');

  useEffect(() => {
    if (animeInfo) {
      document.title = t('watch.documentTitle', {
        title: animeInfo.title,
        site: WEBSITE_NAME,
      });
    }
  }, [animeId, animeInfo, t]);
}
