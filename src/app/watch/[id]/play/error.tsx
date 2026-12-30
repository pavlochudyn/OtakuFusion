'use client';

import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';
import { ErrorState } from '@/components/ui/states/ErrorState';

export default function WatchSeriesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const { t } = useTranslation('common');

  return (
    <ErrorState
      fullPage
      title={t('watch.playerLoadError')}
      message={t('watch.playerLoadHint')}
      showRetry
      onRetry={() => {
        reset();
        router.refresh();
      }}
    />
  );
}