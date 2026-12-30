'use client';
import { RetryButton } from '@/components/ui/RetryButton';
import { WaySelect } from '@/components/ui/WaySelect';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import { ArrowUp, ArrowDown, Flag, Trash2, MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { withNextQuery } from '@/features/auth/lib/safe-next-path';
import { fetchWithRefresh } from '@/lib/fetchWithRefresh';
import { reportReasons, type Thread, type Entry } from './contracts';
import './discussion.scss';

export function Discussion({ animeId }: { animeId: string }) {
  const { t, i18n } = useTranslation('common'),
    { user } = useAuth();
  const [tab, choose] = useState('all'),
    [page, go] = useState(1),
    [body, write] = useState(''),
    [rating, rate] = useState(''),
    [spoiler, hide] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [reporting, setReporting] = useState(''),
    [reported, setReported] = useState<string[]>([]);
  const params = new URLSearchParams({ animeId, tab, page: String(page) });
  const { data, isError, isPending, isFetching, refetch } = useQuery<Thread>({
    queryKey: ['discussion', animeId, tab, page, user?.username ?? null],
    queryFn: async ({ signal }) => {
      const res = await fetch('/api/discussion?' + params, {
        signal,
        cache: 'no-store',
      });
      if (!res.ok) throw Error();
      return res.json();
    },
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  function switchTo(next: string) {
    choose(next);
    go(1);
    warn('');
  }
  async function submit(method: string, fields: Record<string, unknown>) {
    if (busy) return;
    wait(true);
    warn('');
    try {
      const response = await fetchWithRefresh('/api/discussion', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ animeId, ...fields }),
      });
      if (!response.ok) {
        warn(
          response.status === 429
            ? 'slow'
            : response.status === 401
              ? 'login'
              : 'unavailable'
        );
        return;
      }
      if (method === 'POST') {
        write('');
        rate('');
        hide(false);
        switchTo('all');
      }
      if (method === 'DELETE' && data?.items.length === 1 && page > 1)
        go(page - 1);
      await refetch();
    } catch {
      warn('unavailable');
    } finally {
      wait(false);
    }
  }
  async function report(id: string, reason: string) {
    if (busy) return;
    wait(true);
    warn('');
    try {
      const res = await fetchWithRefresh('/api/discussion/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, reason }),
      });
      if (res.ok) {
        setReported((old) => [...old, id]);
        setReporting('');
      } else warn(res.status === 401 ? 'login' : 'unavailable');
    } catch {
      warn('unavailable');
    } finally {
      wait(false);
    }
  }
  function vote(x: Entry, value: number) {
    return (
      <button
        disabled={busy || !user || x.own}
        aria-label={t(value === 1 ? 'community.up' : 'community.down')}
        aria-pressed={x.mine === value}
        onClick={() =>
          submit('PATCH', { id: x.id, value: x.mine === value ? 0 : value })
        }
      >
        {value === 1 ? <ArrowUp size={15} /> : <ArrowDown size={15} />}
      </button>
    );
  }
  return (
    <section className="av-card av-discussion" id="discussion">
      <header>
        <h2 className="av-title">
          <MessageCircle size={18} />
          {t('unified.discussion')} {data?.total ?? ''}
        </h2>
        {['all', 'comments', 'reviews'].map((k) => (
          <button key={k} aria-pressed={k === tab} onClick={() => switchTo(k)}>
            {t(k === 'all' ? 'nav.all' : 'community.' + k)}
          </button>
        ))}
      </header>
      {user ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim())
              void submit('POST', {
                body: body.trim(),
                spoiler,
                rating: rating ? Number(rating) : null,
              });
          }}
        >
          <textarea
            required
            disabled={busy}
            maxLength={2000}
            aria-label={t('community.write')}
            placeholder={t('community.write')}
            value={body}
            onChange={(e) => write(e.target.value)}
          />
          <footer>
            <label>
              <input
                type="checkbox"
                checked={spoiler}
                onChange={(e) => hide(e.target.checked)}
              />
              {t('community.spoiler')}
            </label>
            <WaySelect
              label={t('community.review')}
              value={rating}
              onChange={rate}
              options={[
                { value: '', label: t('community.comment') },
                ...Array.from({ length: 10 }, (_, i) => ({
                  value: String(10 - i),
                  label: t('community.review') + ' · ' + (10 - i) + '/10',
                })),
              ]}
            />
            <button type="submit" disabled={busy || !body.trim()}>
              {t('community.post')}
            </button>
          </footer>
        </form>
      ) : (
        <Link href={withNextQuery('/auth/login', '/watch/' + animeId)}>
          {t('community.login')}
        </Link>
      )}
      {error && <p role="alert">{t('community.' + error)}</p>}
      {isPending ? (
        <p role="status">…</p>
      ) : isError ? (
        <p role="alert">
          {t('community.unavailable')}{' '}
          <RetryButton busy={isFetching} retry={refetch}>
            {t('browse.retry')}
          </RetryButton>
        </p>
      ) : !data?.items.length ? (
        <p>{t('community.empty')}</p>
      ) : (
        data.items.map((x) => (
          <article key={x.id}>
            <header>
              <i>{Array.from(x.author)[0]}</i>
              <b>{x.author}</b>
              {x.rating && <strong>★ {x.rating}/10</strong>}
              <time dateTime={x.created}>
                {new Date(x.created).toLocaleDateString(i18n.language)}
              </time>
            </header>
            {x.spoiler ? (
              <details>
                <summary>{t('community.reveal')}</summary>
                <p>{x.body}</p>
              </details>
            ) : (
              <p>{x.body}</p>
            )}
            <footer>
              {vote(x, 1)}
              {x.votes}
              {vote(x, -1)}
              {x.canDelete && (
                <button
                  disabled={busy}
                  aria-label={t('community.delete')}
                  onClick={() => {
                    if (window.confirm(t('community.confirm')))
                      void submit('DELETE', { id: x.id });
                  }}
                >
                  <Trash2 size={15} />
                </button>
              )}
              {user && !x.own && !reported.includes(x.id) && (
                <button
                  disabled={busy}
                  aria-label={t('community.report')}
                  aria-expanded={reporting === x.id}
                  onClick={() => setReporting(reporting === x.id ? '' : x.id)}
                >
                  <Flag size={15} />
                </button>
              )}
              {reported.includes(x.id) && (
                <span role="status">{t('community.reported')}</span>
              )}
            </footer>
            {reporting === x.id && (
              <footer role="group" aria-label={t('community.why')}>
                {t('community.why')}
                {reportReasons.map((r) => (
                  <button
                    key={r}
                    className="report-reason"
                    disabled={busy}
                    onClick={() => report(x.id, r)}
                  >
                    {t('community.reason.' + r)}
                  </button>
                ))}
              </footer>
            )}
          </article>
        ))
      )}
      {(page > 1 || data?.more) && (
        <footer>
          <button disabled={page <= 1 || busy} onClick={() => go(page - 1)}>
            {t('actions.previous')}
          </button>
          {page}
          <button disabled={!data?.more || busy} onClick={() => go(page + 1)}>
            {t('actions.next')}
          </button>
        </footer>
      )}
    </section>
  );
}
