'use client';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { withNextQuery } from '@/features/auth/lib/safe-next-path';
import { CommentForm } from './CommentForm';
import { CommentItem } from './CommentItem';
import { useDiscussion } from './useDiscussion';
import './discussion.scss';

export function Discussion({ animeId }: { animeId: string }) {
  const { t } = useTranslation('common');
  const thread = useDiscussion(animeId);
  const { user, tab, switchTo, page, go, busy, error, data } = thread;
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
        <CommentForm
          busy={busy}
          onPost={(draft) => thread.submit('POST', draft)}
        />
      ) : (
        <Link href={withNextQuery('/auth/login', '/watch/' + animeId)}>
          {t('community.login')}
        </Link>
      )}
      {error && <p role="alert">{t('community.' + error)}</p>}
      {thread.isPending ? (
        <p role="status">…</p>
      ) : thread.isError ? (
        <p role="alert">
          {t('community.unavailable')}{' '}
          <RetryButton busy={thread.isFetching} retry={thread.refetch}>
            {t('browse.retry')}
          </RetryButton>
        </p>
      ) : !data?.items.length ? (
        <p>{t('community.empty')}</p>
      ) : (
        data.items.map((x) => (
          <CommentItem key={x.id} entry={x} thread={thread} />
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
