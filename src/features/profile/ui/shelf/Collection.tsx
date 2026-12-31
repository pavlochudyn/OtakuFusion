'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { colors, statuses } from '@/features/watch/lib/list';
import { ListStatusSkeleton } from '../ProfileSkeleton';
import { useShelf } from './useLibraryCards';
import '../ViewerLibrary.scss';

export function Collection() {
  const { t } = useTranslation('common');
  const q = useShelf();
  const rows = q.data ?? [];
  const counts = statuses.map((s) => rows.filter((r) => r.status === s).length);

  const percent = rows.length ? Math.round((counts[1] * 100) / rows.length) : 0;
  return (
    <section className="profile-panel list-summary">
      <h2>
        {t('lists.status')}{' '}
        {q.data && <small>{t('lists.title', { count: rows.length })}</small>}
      </h2>
      {q.isError && !q.data ? (
        <RetryButton busy={q.isFetching} retry={q.refetch}>
          {t('lists.retryStats')}
        </RetryButton>
      ) : !q.data ? (
        <ListStatusSkeleton />
      ) : (
        <div>
          <div
            className="completion"
            style={{
              background:
                'conic-gradient(#9784ff ' + percent + '%,#ffffff0d 0)',
            }}
          >
            <div>
              {percent}%<small>{t('lists.COMPLETED')}</small>
            </div>
          </div>
          <div>
            {statuses.map((s, i) => (
              <span key={s}>
                <i style={{ background: colors[s] }} />
                {t('lists.' + s)}
                <b>{counts[i]}</b>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
