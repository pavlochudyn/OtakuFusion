'use client';
import { useRef } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { WaySelect } from '@/components/ui/WaySelect';
import { AuthForm } from '@/features/auth/ui/AuthForm';
import { Subscribe } from '@/features/profile/ui/alerts/Subscribe';
import { statuses, type Status } from '../../lib/list';
import { ListTotals } from './ListTotals';
import { StatusDot } from './StatusDot';
import { useListStatus } from './useListStatus';
import './WatchList.scss';

export function WatchList({ animeId }: { animeId: string }) {
  const { t } = useTranslation('common');
  const dialog = useRef<HTMLDialogElement>(null);
  const {
    user,
    isLoading,
    query: q,
    mutation,
  } = useListStatus(animeId, () => dialog.current?.showModal());
  return (
    <div className="way-list">
      {!user ? (
        <button
          className="way-add"
          disabled={isLoading}
          onClick={() => dialog.current?.showModal()}
        >
          <Plus size={16} /> {t('lists.add')}
        </button>
      ) : (
        <WaySelect
          label={t('lists.add')}
          value={q.data?.mine ?? ''}
          icon={<Plus size={16} />}
          options={[
            ...statuses.map((s) => ({
              value: s,
              label: t('lists.' + s),
              icon: <StatusDot status={s} />,
              disabled: mutation.isPending || !q.data,
            })),
            ...(q.data?.mine
              ? [
                  {
                    value: '',
                    label: t('lists.remove'),
                    disabled: mutation.isPending,
                  },
                ]
              : []),
          ]}
          onChange={(v) => mutation.mutate(v ? (v as Status) : null)}
        />
      )}
      {user && q.data?.mine && (
        <>
          <WaySelect
            label={t('lists.score')}
            value={String(q.data.score ?? 0)}
            options={Array.from(
              new Set([
                0,
                ...Array.from({ length: 10 }, (_, i) => (10 - i) * 10),
                q.data.score ?? 0,
              ])
            ).map((score) => ({
              value: String(score),
              label: score
                ? t('lists.score') + ' · ' + score / 10 + '/10'
                : t('lists.noScore'),
              disabled: mutation.isPending,
            }))}
            onChange={(v) => mutation.mutate(Number(v))}
          />
          {!!q.data.progress && (
            <small>{t('lists.watched', { count: q.data.progress })}</small>
          )}
        </>
      )}
      {user && q.isError && !q.data && (
        <RetryButton busy={q.isFetching} retry={q.refetch}>
          {t('lists.unavailable')}
        </RetryButton>
      )}
      {mutation.isError && <p role="alert">{t('lists.notSaved')}</p>}
      <Subscribe animeId={Number(animeId)} />
      <ListTotals animeId={animeId} />
      <dialog
        aria-label={t('auth.signInTitle')}
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <button
          className="way-close"
          aria-label={t('actions.close')}
          onClick={() => dialog.current?.close()}
        >
          <X size={18} />
        </button>
        <AuthForm onDone={() => dialog.current?.close()} />
      </dialog>
    </div>
  );
}
