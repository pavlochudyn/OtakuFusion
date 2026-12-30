'use client';
import { ArrowDown, ArrowUp, Flag, Trash2 } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { reportReasons, type Entry } from './contracts';
import type { useDiscussion } from './useDiscussion';

export function CommentItem({
  entry: x,
  thread,
}: {
  entry: Entry;
  thread: ReturnType<typeof useDiscussion>;
}) {
  const { t, i18n } = useTranslation('common');
  const { user, busy, submit, report, reporting, setReporting, reported } =
    thread;
  function vote(value: number) {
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
    <article>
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
        {vote(1)}
        {x.votes}
        {vote(-1)}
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
  );
}
