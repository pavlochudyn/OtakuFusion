'use client';
import { Button } from '@/components/ui/Button';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AutoSync } from './AutoSync';
import { signIn } from 'next-auth/react';
import { labels } from '@/features/watch/list';
import { toWay, type Row } from './sync';
import './LibrarySync.scss';
export function LibrarySync() {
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
        setMessage(data.message);
        return;
      }
      if (row) {
        setRows(
          (prev) => prev?.filter((v) => v.animeId !== row.animeId) ?? null
        );
        setMessage(
          row.title +
            ' updated on ' +
            (direction === 'import' ? 'Aniway.' : 'AniList.')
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
          setMessage(data.skipped + ' private or filtered entries skipped.');
      }
    } catch {
      setMessage('Could not confirm sync. Refresh the preview.');
      setRows(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="way-sync">
      <h4>Library sync</h4>
      <AutoSync />
      <h4>Manual comparison</h4>
      <p>
        Compare statuses before syncing. Each button updates one title. No
        deletions. Imported titles may appear on your public profile.
      </p>
      {reconnect ? (
        <Button
          type="button"
          onClick={() => signIn('anilist', { redirectTo: '/profile/manage' })}
        >
          Reconnect AniList
        </Button>
      ) : (
        <Button type="button" disabled={busy} onClick={() => request()}>
          {busy ? 'Working…' : rows ? 'Refresh preview' : 'Compare libraries'}
        </Button>
      )}
      <p role="status">{message}</p>
      {rows && (
        <>
          <h4>
            {rows.length
              ? rows.length + ' differences'
              : 'No remaining differences'}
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
                  Aniway · {row.way ? labels[row.way] : '—'} / AniList ·{' '}
                  {row.remote === 'REPEATING'
                    ? 'Rewatching'
                    : row.remote
                      ? labels[toWay[row.remote]]
                      : '—'}
                </p>
                {row.remote && (
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => request(row, 'import')}
                  >
                    Use on Aniway
                  </Button>
                )}
                {row.way && row.remote !== 'REPEATING' && (
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => request(row, 'export')}
                  >
                    Send to AniList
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
