'use client';

import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';

import { ErrorState } from '@/components/ui/states/ErrorState';

export default function Error({ reset }: { reset: () => void }) {
  const router = useRouter();
  const { t } = useTranslation('common');
  return (
    <ErrorState
      fullPage
      message={t('empty.pageFailed')}
      showRetry
      onRetry={() => {
        reset();
        router.refresh();
      }}
    />
  );
}
