'use client';

import { useTranslation } from '@/i18n/useTranslation';
import { Toaster } from 'sonner';
import 'sonner/dist/styles.css';
import './AppToaster.scss';

export function AppToaster() {
  const { t } = useTranslation('common');
  return (
    <Toaster
      containerAriaLabel={t('alerts.title')}
      className="otakufusion-toaster-banner"
      theme="dark"
      richColors
      position="top-center"
      closeButton
      offset={72}
      gap={10}
      visibleToasts={3}
      toastOptions={{
        duration: 4000,
      }}
    />
  );
}
