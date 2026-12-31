'use client';
import { useState } from 'react';
import { TitleLink } from '@/components/ui/TitleLink';
import { Check, Flag, Trash2 } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { Button } from '@/components/ui/Button';
import { reportReasons } from './contracts';
import './report-queue.scss';

export interface ReportedPost {
  id: string;
  animeId: string;
  author: string;
  body: string;
  created: string;
  reasons: string[];
}
export function ReportQueue({ posts }: { posts: ReportedPost[] }) {
  const { t, i18n } = useTranslation('common');
  const [done, setDone] = useState<string[]>([]),
    [busy, setBusy] = useState(''),
    [failed, setFailed] = useState(false);
  const rows = posts.filter((x) => !done.includes(x.id));
  async function settle(post: ReportedPost, remove: boolean) {
    if (busy || (remove && !window.confirm(t('community.confirm')))) return;
    setBusy(post.id);
    setFailed(false);
    try {
      const res = await fetch(
        remove ? '/api/discussion' : '/api/discussion/report',
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            remove ? { id: post.id, animeId: post.animeId } : { id: post.id }
          ),
        }
      );
      // 404 means the author has already removed the post.
      if (res.ok || res.status === 404) setDone((old) => [...old, post.id]);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy('');
    }
  }
  return (
    <section className="report-queue">
      <h1>
        <Flag size={22} />
        {t('community.reports')}
        <small>{rows.length}</small>
      </h1>
      {failed && <p role="alert">{t('community.unavailable')}</p>}
      {!rows.length && <p role="status">{t('community.noReports')}</p>}
      {rows.map((x) => (
        <article key={x.id}>
          <header>
            <b>{x.author}</b>
            <time dateTime={x.created}>
              {new Date(x.created).toLocaleDateString(i18n.language)}
            </time>
            <TitleLink href={'/watch/' + x.animeId + '#discussion'}>
              {t('community.openPost')}
            </TitleLink>
          </header>
          <p>{x.body}</p>
          <ul>
            {reportReasons
              .filter((r) => x.reasons.includes(r))
              .map((r) => (
                <li key={r}>
                  {t('community.reason.' + r)} ·{' '}
                  {x.reasons.filter((y) => y === r).length}
                </li>
              ))}
          </ul>
          <footer>
            <Button disabled={!!busy} onClick={() => settle(x, false)}>
              <Check size={16} />
              {t('community.keep')}
            </Button>
            <Button
              tone="danger"
              disabled={!!busy}
              onClick={() => settle(x, true)}
            >
              <Trash2 size={16} />
              {t('community.delete')}
            </Button>
          </footer>
        </article>
      ))}
    </section>
  );
}
