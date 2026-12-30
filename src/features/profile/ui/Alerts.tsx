'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useState, useRef, useEffect } from 'react';
import {
  Bell,
  BellRing,
  Check,
  SlidersHorizontal,
  BellOff,
} from 'lucide-react';
import Link from 'next/link';
import { relativeTime } from '@/i18n/relative-time';
import { useAuth } from '@/context/AuthContext';
import './account.scss';
type Notice = {
  id: string;
  title: string;
  episode: number;
  animeId: number;
  read: boolean;
  airedAt: string;
};
type Inbox = {
  items: Notice[];
  enabled: boolean;
  subscriptions: number[];
  unread: number;
  more: boolean;
  delayed: boolean;
};
const endpoint = '/api/notifications';
function useInbox(before = '') {
  const { user } = useAuth(),
    client = useQueryClient();
  const key = ['alerts', user?.id];
  const q = useQuery({
    queryKey: [...key, before],
    enabled: !!user,
    staleTime: 60000,
    refetchInterval: before ? false : 300000,
    queryFn: async (): Promise<Inbox> => {
      const r = await fetch(endpoint + '?before=' + encodeURIComponent(before));
      if (!r.ok) throw Error();
      return r.json();
    },
  });
  const m = useMutation({
    mutationFn: async (input: object) => {
      const r = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!r.ok) throw Error();
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  return { q, m, user };
}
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
export function Alerts({ history = false }: { history?: boolean }) {
  const { t, i18n } = useTranslation('common');
  const [settings, show] = useState(false);
  const [pages, setPages] = useState<string[]>([]),
    [open, set] = useState(false);
  const { q, m, user } = useInbox(pages.at(-1));
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(e: Event) {
      if (!ref.current?.contains(e.target as Node)) set(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        set(false);
        ref.current?.querySelector('button')?.focus();
      }
    }
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  if (!user) return null;
  const d = q.data;
  return (
    <div ref={ref} className={history ? 'way-history' : 'way-bell'}>
      {!history && (
        <button
          aria-label={t('alerts.unread', { number: d?.unread ?? 0 })}
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          <Bell size={16} />
          {!!d?.unread && <b>{d.unread}</b>}
        </button>
      )}
      {(history || open) && (
        <section className="way-inbox">
          <header>
            {history ? (
              <h1>{t('alerts.title')}</h1>
            ) : (
              <strong>{t('alerts.title')}</strong>
            )}
            <button
              aria-label={t('alerts.preferences')}
              aria-expanded={settings}
              onClick={() => show(!settings)}
            >
              <SlidersHorizontal size={15} />
            </button>
            <button
              disabled={m.isPending || !d?.unread}
              onClick={() => m.mutate({ read: 'all' })}
            >
              {t('alerts.readAll')}
            </button>
          </header>
          {q.isError ? (
            <RetryButton busy={q.isFetching} retry={q.refetch}>
              {t('alerts.loadFailed')}
            </RetryButton>
          ) : !d ? (
            <p>{t('actions.loading')}</p>
          ) : (
            <>
              {settings && (
                <label>
                  {t('alerts.episodes')}
                  <input
                    type="checkbox"
                    role="switch"
                    checked={d.enabled}
                    disabled={m.isPending}
                    onChange={() => m.mutate({ enabled: !d.enabled })}
                  />
                </label>
              )}
              {d.delayed && <p>{t('alerts.delayed')}</p>}
              {m.isError && <p role="alert">{t('alerts.saveFailed')}</p>}
              {!d.items.length && (
                <div className="notice-empty">
                  <BellOff size={21} />
                  <strong>{t('alerts.empty')}</strong>
                  <small>
                    {t(d.enabled ? 'alerts.hint' : 'alerts.paused')}
                  </small>
                </div>
              )}
              {d.items.slice(0, history ? 20 : 5).map((n) => (
                <article key={n.id} data-unread={!n.read}>
                  <Bell size={16} />
                  <Link
                    href={'/watch/' + n.animeId}
                    onClick={() => {
                      set(false);
                      if (!n.read) m.mutate({ read: n.id });
                    }}
                  >
                    <strong>{n.title}</strong>
                    <small>{t('alerts.item', { number: n.episode })}</small>
                    <time dateTime={n.airedAt}>
                      {relativeTime(new Date(n.airedAt), i18n.language)}
                    </time>
                  </Link>
                  {!n.read && (
                    <button
                      aria-label={t('alerts.read', { title: n.title })}
                      disabled={m.isPending}
                      onClick={() => m.mutate({ read: n.id })}
                    >
                      <Check size={18} />
                    </button>
                  )}
                </article>
              ))}
              {history ? (
                <div>
                  {pages.length > 0 && (
                    <button onClick={() => setPages(pages.slice(0, -1))}>
                      {t('alerts.newer')}
                    </button>
                  )}
                  {d.more && (
                    <button
                      onClick={() =>
                        setPages([...pages, d.items[d.items.length - 1].id])
                      }
                    >
                      {t('alerts.older')}
                    </button>
                  )}
                </div>
              ) : (
                <Link href="/notifications" onClick={() => set(false)}>
                  {t('alerts.viewAll')}
                </Link>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
