'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import { colors, statuses } from '../../lib/list';
import { StatusDot } from './StatusDot';
import { useAniListStats } from './useAniListStats';

/** How many AniList members keep the title in each list. */
export function ListTotals({ animeId }: { animeId: string }) {
  const { t, i18n } = useTranslation('common');
  const stats = useAniListStats(animeId);
  const counts = stats.data;
  const total = counts ? statuses.reduce((n, s) => n + counts[s], 0) : 0;
  return (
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
              <StatusDot status={s} />
              {t('lists.' + s)}
              <strong style={{ color: colors[s] }}>
                {counts?.[s].toLocaleString(i18n.language) ?? '—'}
              </strong>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
