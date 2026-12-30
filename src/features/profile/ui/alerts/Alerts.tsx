'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, BellOff, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { useDismiss } from '@/hooks/useDismiss';
import { NoticeItem } from './NoticeItem';
import { useInbox } from './useInbox';
import '../account.scss';

export function Alerts({ history = false }: { history?: boolean }) {
  const { t } = useTranslation('common');
  const [settings, show] = useState(false);
  const [pages, setPages] = useState<string[]>([]),
    [open, set] = useState(false);
  const { q, m, user } = useInbox(pages.at(-1));
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, ref, (byKeyboard) => {
    set(false);
    if (byKeyboard) ref.current?.querySelector('button')?.focus();
  });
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
                <NoticeItem
                  key={n.id}
                  notice={n}
                  busy={m.isPending}
                  onRead={() => m.mutate({ read: n.id })}
                  onOpen={() => set(false)}
                />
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
