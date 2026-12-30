'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { RetryButton } from '@/components/ui/RetryButton';

import { PanelSkeleton, ShelfSkeleton, CardBone } from './ProfileSkeleton';
import { useState, useMemo, useEffect, useRef } from 'react';
import {
  useQueries,
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Bookmark, LibraryBig } from 'lucide-react';
import { Card } from '@/features/catalog/ui/Card/Card';
import { WaySelect } from '@/components/ui/WaySelect';
import { localizeGenreName } from '@/i18n/localize-genre';
import { colors, statuses, type Status } from '@/features/watch/list';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import type { ContinueWatchingEntry } from '@/shared/types/ContinueWatchingEntry';
import { libraryItems } from '../lib/library';
import { useFavoritesQuery } from '@/hooks/useFavorites';
import './ViewerLibrary.scss';
type Row = {
  score: number;
  progress: number;
  animeId: number;
  status: Status;
  anime?: AnimeInfo | null;
};
function useShelf() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['shelf', user?.id, false],
    enabled: !!user,
    staleTime: 30000,
    queryFn: async ({ signal }): Promise<Row[]> => {
      const r = await fetch('/api/library', {
        signal,
      });
      if (!r.ok) throw Error();
      return r.json();
    },
  });
}
// Two independent lanes keep the first screen responsive without bursting AniList.
function createQueue() {
  const lanes = [Promise.resolve(), Promise.resolve()];
  let next = 0;
  return (load: () => Promise<Row[]>) => {
    const index = next++ % lanes.length;
    const task = lanes[index].then(load);
    lanes[index] = task.then(
      () => {},
      () => {}
    );
    return task;
  };
}

function useCards() {
  const shelf = useShelf();
  const { user } = useAuth();
  const enqueue = useMemo(() => createQueue(), []);
  const batches = useMemo(() => {
    const ids = (shelf.data ?? []).map((row) => row.animeId);
    return Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) =>
      ids.slice(i * 50, i * 50 + 50)
    );
  }, [shelf.data]);
  const cards = useQueries({
    queries: batches.map((ids) => ({
      queryKey: ['library-cards', user?.id, ids],
      staleTime: (query: { state: { data: Row[] | undefined } }) =>
        query.state.data?.some((row) => !row.anime) ? 0 : 300000,
      retry: false,
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        enqueue(async (): Promise<Row[]> => {
          signal.throwIfAborted();
          const res = await fetch('/api/library?cards&ids=' + ids.join(','), {
            signal,
          });
          if (!res.ok) throw Error('Library cards unavailable');
          return res.json();
        }),
    })),
  });
  const metadata = new Map<number, AnimeInfo | null>();
  for (const batch of cards)
    for (const row of batch.data ?? [])
      metadata.set(row.animeId, row.anime ?? null);
  const data = shelf.data?.flatMap((row, i) => {
    const batch = cards[Math.floor(i / 50)];
    // A successful batch omits titles excluded by the content policy.
    if (batch.data && !metadata.has(row.animeId)) return [];
    return [
      {
        ...row,
        anime:
          metadata.get(row.animeId) ?? (batch.isPending ? undefined : null),
      },
    ];
  });
  return { ...shelf, data, pending: cards.some((b) => b.isPending) };
}

function MoreCards({ more }: { more: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) more();
      },
      { rootMargin: '900px' }
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [more]);
  return <div ref={ref} aria-hidden="true" />;
}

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
        <small>{t('lists.title', { count: rows.length })}</small>
      </h2>
      {q.isError && !q.data ? (
        <RetryButton busy={q.isFetching} retry={q.refetch}>
          {t('lists.retryStats')}
        </RetryButton>
      ) : !q.data ? (
        <PanelSkeleton />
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
export function FavoriteShelf() {
  const { t } = useTranslation('common');
  const f = useFavoritesQuery(true);
  return (
    <section className="profile-panel board-favorites av-library embedded">
      <h2>
        {t('profile.favorites')}{' '}
        <Link href="/profile/favorites?tab=favorites">
          {t('actions.viewAll')} →
        </Link>
      </h2>
      {f.isError && !f.data ? (
        <RetryButton busy={f.isFetching} retry={f.refetch}>
          {t('lists.retryFavorites')}
        </RetryButton>
      ) : f.isLoading ? (
        <PanelSkeleton />
      ) : !f.data?.length ? (
        <Link href="/anime" className="empty-fav">
          <Bookmark size={20} />
          {t('lists.bookmark')}
          <small>{t('lists.explore')}</small>
        </Link>
      ) : (
        <div className="av-saved-grid">
          {f.data.slice(0, 5).map((anime) => (
            <Card key={anime.id} anime={anime} />
          ))}
        </div>
      )}
    </section>
  );
}
export function Recommendations() {
  const { t } = useTranslation('common');
  const rows = useShelf().data ?? [];
  const { user } = useAuth();
  const picks = useQuery({
    queryKey: ['shelf', user?.id, 'picks'],
    enabled:
      !!user &&
      rows.some((r) => r.status === 'COMPLETED' || r.status === 'WATCHING'),
    staleTime: 300000,
    retry: false,
    queryFn: async ({ signal }): Promise<AnimeInfo[]> => {
      const res = await fetch('/api/library/picks', { signal });
      if (!res.ok) throw Error('Recommendations unavailable');
      return res.json();
    },
  });

  if (!picks.data?.length) return null;
  return (
    <section className="profile-panel board-picks">
      <h2 id="profile-picks-title">
        {t('lists.forYou')} <small>{t('lists.basedOn')}</small>
      </h2>
      <div
        className="profile-picks"
        role="region"
        aria-labelledby="profile-picks-title"
        tabIndex={0}
      >
        {picks.data.map((anime) => (
          <Card key={anime.id} anime={anime} />
        ))}
      </div>
    </section>
  );
}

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
  const q = useCards(),
    client = useQueryClient();
  const [genre, pickGenre] = useState(''),
    [format, pickFormat] = useState('');
  const [filter, set] = useState('All');
  const m = useMutation({
    mutationFn: async ({
      animeId,
      status,
    }: {
      animeId: number;
      status: string;
    }) => {
      const r = await fetch('/api/list/' + animeId, {
        method: status ? 'PUT' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: status ? JSON.stringify({ status }) : undefined,
      });
      if (!r.ok) throw Error();
    },
    onSuccess: async (_, v) => {
      void client.invalidateQueries(
        { queryKey: ['ani-sync'] },
        { cancelRefetch: false }
      );
      await Promise.all([
        client.invalidateQueries({ queryKey: ['shelf'] }),
        client.invalidateQueries({ queryKey: ['status', String(v.animeId)] }),
      ]);
    },
  });
  const rows = libraryItems(
    (q.data ?? [])
      .filter(
        (r) =>
          (filter === 'All' || r.status === filter) &&
          (!genre || r.anime?.genres?.includes(genre)) &&
          (!format || r.anime?.tvInfo?.showType === format)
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
    <>
      <div className="shelf-grid">
        <aside>
          <div
            className="way-switch"
            role="group"
            aria-label={t('lists.status')}
          >
            {(['All', ...statuses] as const).map((s) => (
              <button
                key={s}
                aria-pressed={filter === s}
                onClick={() => set(s)}
              >
                {s !== 'All' && <i style={{ background: colors[s] }} />}
                {t(s === 'All' ? 'lists.all' : 'lists.' + s)}
                <small>
                  {s === 'All'
                    ? data.length
                    : data.filter((r) => r.status === s).length}
                </small>
              </button>
            ))}
          </div>
          {(
            [
              [
                'format',
                format,
                pickFormat,
                data.map((r) => r.anime?.tvInfo?.showType || ''),
              ],
              [
                'genre',
                genre,
                pickGenre,
                data.flatMap((r) => r.anime?.genres ?? []),
              ],
            ] as const
          ).map(([name, value, pick, values]) =>
            !values.some(Boolean) && q.pending ? (
              <div key={name} className="facet-bone" />
            ) : (
              values.some(Boolean) && (
                <details
                  open={window.matchMedia('(min-width: 851px)').matches}
                  key={name}
                >
                  <summary>{t('browse.' + name)}</summary>
                  {[...new Set(values.filter(Boolean))].sort().map((v) => (
                    <button
                      key={v}
                      aria-pressed={value === v}
                      onClick={() => pick(value === v ? '' : v)}
                    >
                      {name === 'genre' ? localizeGenreName(v, t) : v}
                    </button>
                  ))}
                </details>
              )
            )
          )}
        </aside>
        <div>
          {m.isError && <p role="alert">{t('lists.updateFailed')}</p>}
          {!rows.length && q.pending ? (
            <div className="av-saved-grid">
              <CardBone />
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
              if (r.anime === undefined) return <CardBone key={r.animeId} />;
              const ep = history.find(
                (e) => e.id === String(r.animeId) || e.data_id === r.animeId
              )?.episodeNum;
              return (
                <div key={r.animeId} className="shelf-item">
                  {r.anime ? (
                    <Card anime={r.anime} />
                  ) : (
                    <p className="shelf-missing">
                      {r.title} · {t('lists.noMetadata')}
                    </p>
                  )}
                  <small
                    className="shelf-progress"
                    style={{ color: colors[r.status] }}
                  >
                    ● {t('lists.' + r.status)}{' '}
                    {r.progress
                      ? ' · ' + t('lists.watched', { count: r.progress })
                      : ''}{' '}
                    {r.score ? ' · ' + r.score / 10 + '/10' : ''}{' '}
                    {ep ? ' · ' + t('lists.ep', { number: ep }) : ''}
                  </small>
                  <WaySelect
                    label={t('lists.change')}
                    value={r.status}
                    options={[
                      ...statuses.map((s) => ({
                        value: s,
                        label: t('lists.' + s),
                        disabled: m.isPending,
                      })),
                      {
                        value: '',
                        label: t('lists.remove'),
                        disabled: m.isPending,
                      },
                    ]}
                    onChange={(status) =>
                      m.mutate({ animeId: r.animeId, status })
                    }
                  />
                </div>
              );
            })}
          </div>
          {rows.length > limit && (
            <MoreCards more={() => show((n) => n + 30)} />
          )}
        </div>
      </div>
    </>
  );
}
