'use client';
import { Button } from '@/components/ui/Button';

import { CloudOff, RotateCw } from 'lucide-react';
import { useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/lib/utils';
import './empty-error-state.scss';

interface ErrorStateProps {
  title?: string;
  message?: string;
  icon?: ReactNode;
  showRetry?: boolean;
  onRetry?: () => void;
  fullPage?: boolean;
}

export function ErrorState({
  title,
  message,
  icon,
  showRetry = true,
  onRetry,
  fullPage = false,
}: ErrorStateProps) {
  const router = useRouter();
  const { t } = useTranslation('common');

  const [pending, start] = useTransition();
  function handleRetry() {
    start(() => {
      if (onRetry) onRetry();
      else router.refresh();
    });
  }

  return (
    <div
      role="alert"
      aria-busy={pending}
      className={cn('of-feedback', fullPage && 'of-feedback--full')}
    >
      <div className="of-feedback__icon">{icon ?? <CloudOff size={28} />}</div>
      <h2 className="of-feedback__title">{title ?? t('empty.errorTitle')}</h2>
      <p className="of-feedback__message">
        {message ?? t('empty.errorMessage')}
      </p>
      {showRetry ? (
        <Button
          type="button"
          onClick={handleRetry}
          disabled={pending}
          className="hero-cta hero-cta--compact of-feedback__action"
        >
          <RotateCw size={16} />
          {t(pending ? 'actions.loading' : 'actions.retry')}
        </Button>
      ) : null}
    </div>
  );
}
