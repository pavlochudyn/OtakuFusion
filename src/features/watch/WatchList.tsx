'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { Subscribe } from '@/features/profile/ui/Alerts';
import { useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthForm } from '@/features/auth/AuthForm';
import { WaySelect } from '@/components/ui/WaySelect';
import { colors, statuses, type Snapshot, type Status } from './list';
import './WatchList.scss';

export function useAniListStats(animeId: string) {
  return useQuery({
    enabled: !!animeId,
    queryKey: ['anilist-distribution', animeId],
    queryFn: async ({
      signal,
    }): Promise<
      Snapshot['counts'] & {
        averageScore?: number | null;
        ratings?: number | null;
      }
    > => {
      const res = await fetch(
        '/api/anilist/distribution/' + encodeURIComponent(animeId),
        { signal }
      );
      if (!res.ok) throw Error('AniList unavailable');
      return res.json();
    },
    staleTime: 900000,
    retry: false,
  });
}
function dot(s: Status) {
  return (
    <i
      aria-hidden
      style={{
        background: colors[s],
        width: 8,
        height: 8,
        flexShrink: 0,
        borderRadius: '50%',
      }}
    />
  );
}
export function WatchList({ animeId }: { animeId: string }) {
  const { t, i18n } = useTranslation('common');
  const { user, isLoading } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const client = useQueryClient();
  const key = ['status', animeId, user?.id ?? 'guest'];
  async function request(
    method: string,
    status?: Status | number | null,
    signal?: AbortSignal
  ): Promise<Snapshot> {
    const res = await fetch('/api/list/' + encodeURIComponent(animeId), {
      method,
      signal,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body:
        typeof status === 'number'
          ? JSON.stringify({ score: status })
          : status
            ? JSON.stringify({ status })
            : undefined,
    });
    if (res.status === 401) dialog.current?.showModal();
    if (!res.ok) throw Error('list');
    return res.json();
  }
  const q = useQuery({
    queryKey: key,
    enabled: !isLoading && !!user,
    queryFn: ({ signal }) => request('GET', null, signal),
    staleTime: 15000,
  });
  const mutation = useMutation({
    mutationFn: (s: Status | number | null) =>
      request(s !== null ? 'PUT' : 'DELETE', s),
    onMutate: async (s) => {
      await client.cancelQueries({ queryKey: key });
      const old = client.getQueryData<Snapshot>(key);
      if (old && typeof s !== 'number') {
        const counts = { ...old.counts };
        if (old.mine) counts[old.mine]--;
        if (s) counts[s]++;
        client.setQueryData(key, { ...old, mine: s, counts });
      }
      return { old, key };
    },
    onError: (_, __, ctx) => {
      if (ctx?.old) client.setQueryData(ctx.key, ctx.old);
    },
    onSuccess: (result, _, ctx) => {
      client.setQueryData(ctx.key, result);
      void client.invalidateQueries(
        { queryKey: ['ani-sync'] },
        { cancelRefetch: false }
      );
      void client.invalidateQueries({ queryKey: ['shelf'] });
      void client.invalidateQueries({
        queryKey: ['status', animeId],
        refetchType: 'none',
      });
    },
  });
  const stats = useAniListStats(animeId);
  const counts = stats.data;
  const total = counts ? statuses.reduce((n, s) => n + counts[s], 0) : 0;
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
              icon: dot(s),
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
      <div className="way-totals" aria-live="polite">
        <div>
          {t('lists.inLists').toLocaleUpperCase(i18n.language)}{' '}
          <a
            href={'https://anilist.co/anime/' + animeId}
            target="_blank"
            rel="noopener noreferrer"
          >
            AniList ↗
          </a>
          <strong>{counts ? total.toLocaleString(i18n.language) : '—'}</strong>
        </div>
        {stats.isError && !counts ? (
          <RetryButton busy={stats.isFetching} retry={stats.refetch}>
            {t('lists.statsRetry')}
          </RetryButton>
        ) : (
          <>
            <div className="way-segments" aria-hidden>
              {statuses.map((s) => (
                <i
                  key={s}
                  style={{
                    width:
                      (counts && total ? (100 * counts[s]) / total : 0) + '%',
                    background: colors[s],
                  }}
                />
              ))}
            </div>
            {statuses.map((s) => (
              <div key={s}>
                {dot(s)}
                {t('lists.' + s)}
                <strong style={{ color: colors[s] }}>
                  {counts?.[s].toLocaleString(i18n.language) ?? '—'}
                </strong>
              </div>
            ))}
          </>
        )}
      </div>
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
