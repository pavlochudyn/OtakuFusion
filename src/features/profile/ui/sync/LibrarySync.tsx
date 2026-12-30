'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { Button } from '@/components/ui/Button';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AutoSync } from './AutoSync';
import { signIn } from 'next-auth/react';
import { localizeMessage } from '@/i18n/localize-message';
import { toWay, type Row } from '../../lib/sync';
import './LibrarySync.scss';
export function LibrarySync() {
  const { t } = useTranslation('common');
  const client = useQueryClient();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reconnect, setReconnect] = useState(false);
  async function request(row?: Row, direction?: 'import' | 'export') {
    setBusy(true);
    setMessage('');
    setReconnect(false);
    try {
      const res = await fetch('/api/anilist/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          row
            ? {
                animeId: row.animeId,
                way: row.way,
                remote: row.remote,
                direction,
              }
            : { preview: true }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setReconnect(res.status === 401);
        setRows(null);
        setMessage(localizeMessage(data.message ?? ''));
        return;
      }
      if (row) {
        setRows(
          (prev) => prev?.filter((v) => v.animeId !== row.animeId) ?? null
        );
        setMessage(
          t('sync.updated', {
            title: row.title,
            site: direction === 'import' ? 'Aniway' : 'AniList',
          })
        );
        if (direction === 'import') {
          void client.invalidateQueries({ queryKey: ['shelf'] });
          void client.invalidateQueries({
            queryKey: ['status', String(row.animeId)],
          });
        }
      } else {
        setRows(data.rows);
        if (data.skipped)
          setMessage(t('sync.private', { number: data.skipped }));
      }
    } catch {
      setMessage(t('messages.syncUnconfirmed'));
      setRows(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="way-sync">
      <h4>{t('sync.title')}</h4>
      <AutoSync />
      <h4>{t('sync.manual')}</h4>
      <p>{t('sync.manualHint')}</p>
      {reconnect ? (
        <Button
          type="button"
          onClick={() => signIn('anilist', { redirectTo: '/profile/manage' })}
        >
          {t('sync.reconnect')}
        </Button>
      ) : (
        <Button type="button" disabled={busy} onClick={() => request()}>
          {t(busy ? 'sync.working' : rows ? 'sync.refresh' : 'sync.compare')}
        </Button>
      )}
      <p role="status">{message}</p>
      {rows && (
        <>
          <h4>
            {rows.length
              ? t('sync.differences', { number: rows.length })
              : t('sync.none')}
          </h4>
          <ul>
            {rows.map((row) => (
              <li key={row.animeId}>
                <a
                  href={'https://anilist.co/anime/' + row.animeId}
                  target="_blank"
                  rel="noreferrer"
                >
                  {row.title} ↗
                </a>
                <p>
                  Aniway · {row.way ? t('lists.' + row.way) : '—'} / AniList ·{' '}
                  {row.remote === 'REPEATING'
                    ? t('sync.rewatching')
                    : row.remote
                      ? t('lists.' + toWay[row.remote])
                      : '—'}
                </p>
                {row.remote && (
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => request(row, 'import')}
                  >
                    {t('sync.use')}
                  </Button>
                )}
                {row.way && row.remote !== 'REPEATING' && (
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => request(row, 'export')}
                  >
                    {t('sync.send')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
