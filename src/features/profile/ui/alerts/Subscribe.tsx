'use client';
import { Bell, BellRing } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { useInbox } from './useInbox';
import '../account.scss';

export function Subscribe({ animeId }: { animeId: number }) {
  const { t } = useTranslation('common');
  const { q, m, user } = useInbox();
  if (!user) return null;
  const active = q.data?.subscriptions.includes(animeId);
  return (
    <>
      <button
        className="way-add"
        disabled={m.isPending || !q.data}
        aria-pressed={active}
        onClick={() => m.mutate({ animeId, subscribe: !active })}
      >
        {active ? <BellRing size={16} /> : <Bell size={16} />}{' '}
        {t(active ? 'alerts.subscribed' : 'alerts.notify')}
        {q.data && !q.data.enabled ? ' · ' + t('alerts.pausedShort') : ''}
      </button>
      {(m.isError || q.isError) && (
        <small role="alert">{t('alerts.unavailable')}</small>
      )}
    </>
  );
}
