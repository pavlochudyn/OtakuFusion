'use client';
import { useState } from 'react';
import Link from 'next/link';
import { LibraryBig } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';
import type { ContinueWatchingEntry } from '@/shared/types/ContinueWatchingEntry';
import { libraryItems } from '../../lib/library';
import { CardBone, ShelfSkeleton } from '../ProfileSkeleton';
import { MoreCards } from './MoreCards';
import { ShelfFilters, type ShelfFilter } from './ShelfFilters';
import { ShelfItem } from './ShelfItem';
import { useChangeStatus } from './useChangeStatus';
import { useLibraryCards } from './useLibraryCards';
import '../ViewerLibrary.scss';

export function Shelf({
  history,
  query,
  alpha,
}: {
  history: ContinueWatchingEntry[];
  query: string;
  alpha: boolean;
}) {
  const { t } = useTranslation('common');
  const [limit, show] = useState(30);
  const q = useLibraryCards();
  const m = useChangeStatus();
  const [filter, setFilter] = useState<ShelfFilter>({
    status: 'All',
    format: '',
    genre: '',
  });
  const rows = libraryItems(
    (q.data ?? [])
      .filter(
        (r) =>
          (filter.status === 'All' || r.status === filter.status) &&
          (!filter.genre || r.anime?.genres?.includes(filter.genre)) &&
          (!filter.format || r.anime?.tvInfo?.showType === filter.format)
      )
      .map((r) => ({
        ...r,
        title: r.anime?.title ?? 'Anime #' + r.animeId,
        japanese_title: r.anime?.japanese_title,
      })),
    query,
    alpha
  );
  if (q.isError && !q.data)
    return (
      <RetryButton busy={q.isFetching} retry={q.refetch}>
        {t('lists.loadFailed')}
      </RetryButton>
    );
  const data = q.data;
  if (!data) return <ShelfSkeleton />;
  return (
    <div className="shelf-grid">
      <ShelfFilters
        data={data}
        pending={q.pending}
        filter={filter}
        onChange={(change) => setFilter((old) => ({ ...old, ...change }))}
      />
      <div>
        {m.isError && <p role="alert">{t('lists.updateFailed')}</p>}
        {!rows.length && q.pending ? (
          <div className="av-saved-grid">
            <CardBone status />
          </div>
        ) : (
          !rows.length && (
            <div className="av-empty">
              <LibraryBig size={23} />
              <strong>
                {t(data.length ? 'lists.noMatch' : 'lists.empty')}
              </strong>
              {data.length ? (
                <small>{t('lists.tryFilter')}</small>
              ) : (
                <Link href="/anime">{t('lists.browse')}</Link>
              )}
            </div>
          )
        )}
        <div className="av-saved-grid">
          {rows.slice(0, limit).map((r) => {
            if (r.anime === undefined)
              return <CardBone key={r.animeId} status />;
            const ep = history.find(
              (e) => e.id === String(r.animeId) || e.data_id === r.animeId
            )?.episodeNum;
            return (
              <ShelfItem
                key={r.animeId}
                row={r}
                episode={ep}
                busy={m.isPending}
                onStatus={(status) => m.mutate({ animeId: r.animeId, status })}
              />
            );
          })}
        </div>
        {rows.length > limit && <MoreCards more={() => show((n) => n + 30)} />}
      </div>
    </div>
  );
}
