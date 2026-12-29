'use client';
import { PanelSkeleton, ProfileSkeleton } from './ProfileSkeleton';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Bookmark, LibraryBig } from 'lucide-react';
import { Card } from '@/components/Card/Card';
import { WaySelect } from '@/components/ui/WaySelect';
import { colors, labels, statuses, type Status } from '@/features/watch/list';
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
function useShelf(cards: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['shelf', user?.id, cards],
    enabled: !!user,
    staleTime: 30000,
    queryFn: async ({ signal }): Promise<Row[]> => {
      const r = await fetch('/api/library' + (cards ? '?cards' : ''), {
        signal,
      });
      if (!r.ok) throw Error();
      return r.json();
    },
  });
}
export function Collection() {
  const q = useShelf(false);
  const rows = q.data ?? [];
  const counts = statuses.map((s) => rows.filter((r) => r.status === s).length);

  const percent = rows.length ? Math.round((counts[1] * 100) / rows.length) : 0;
  return (
    <section className="profile-panel list-summary">
      <h2>
        List status <small>{rows.length} titles</small>
      </h2>
      {q.isError && !q.data ? (
        <button onClick={() => q.refetch()}>Retry statistics</button>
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
              {percent}%<small>Completed</small>
            </div>
          </div>
          <div>
            {statuses.map((s, i) => (
              <span key={s}>
                <i style={{ background: colors[s] }} />
                {labels[s]}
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
  const f = useFavoritesQuery(true);
  return (
    <section className="profile-panel board-favorites av-library embedded">
      <h2>
        Favorites{' '}
        <Link href="/profile/favorites?tab=favorites">View all →</Link>
      </h2>
      {f.isError && !f.data ? (
        <button onClick={() => f.refetch()}>Retry favorites</button>
      ) : f.isLoading ? (
        <PanelSkeleton />
      ) : !f.data?.length ? (
        <Link href="/anime" className="empty-fav">
          <Bookmark size={20} />
          Bookmark your favorite anime<small>Explore catalog →</small>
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
  const rows = useShelf(false).data ?? [];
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
        For you <small>Based on your watch list</small>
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
  const q = useShelf(true),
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
      window.dispatchEvent(new Event('way-list-change'));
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
      <button onClick={() => q.refetch()}>Unable to load lists · Retry</button>
    );
  if (!q.data) return <ProfileSkeleton pane="lists" body />;
  return (
    <>
      <div className="shelf-grid">
        <aside>
          <div className="way-switch" role="group" aria-label="List status">
            {(['All', ...statuses] as const).map((s) => (
              <button
                key={s}
                aria-pressed={filter === s}
                onClick={() => set(s)}
              >
                {s !== 'All' && <i style={{ background: colors[s] }} />}
                {s === 'All' ? s : labels[s]}
                <small>
                  {s === 'All'
                    ? q.data.length
                    : q.data.filter((r) => r.status === s).length}
                </small>
              </button>
            ))}
          </div>
          {(
            [
              [
                'Format',
                format,
                pickFormat,
                q.data.map((r) => r.anime?.tvInfo?.showType || ''),
              ],
              [
                'Genre',
                genre,
                pickGenre,
                q.data.flatMap((r) => r.anime?.genres ?? []),
              ],
            ] as const
          ).map(
            ([name, value, pick, values]) =>
              values.some(Boolean) && (
                <details open key={name}>
                  <summary>{name}</summary>
                  {[...new Set(values.filter(Boolean))].sort().map((v) => (
                    <button
                      key={v}
                      aria-pressed={value === v}
                      onClick={() => pick(value === v ? '' : v)}
                    >
                      {v}
                    </button>
                  ))}
                </details>
              )
          )}
        </aside>
        <div>
          {m.isError && (
            <p role="alert">Could not update your list. Try again.</p>
          )}
          {!rows.length && (
            <div className="av-empty">
              <LibraryBig size={23} />
              <strong>
                {q.data.length ? 'No matching titles' : 'Your list is empty'}
              </strong>
              {q.data.length ? (
                <small>Try another search or filter.</small>
              ) : (
                <Link href="/anime">Browse anime →</Link>
              )}
            </div>
          )}
          <div className="av-saved-grid">
            {rows.map((r) => {
              const ep = history.find(
                (e) => e.id === String(r.animeId) || e.data_id === r.animeId
              )?.episodeNum;
              return (
                <div key={r.animeId} className="min-w-0">
                  {r.anime ? (
                    <Card anime={r.anime} />
                  ) : (
                    <p>{r.title} · Metadata unavailable</p>
                  )}
                  <small
                    className="my-2 block"
                    style={{ color: colors[r.status] }}
                  >
                    ● {labels[r.status]}{' '}
                    {r.progress ? ' · Watched ' + r.progress : ''}{' '}
                    {r.score ? ' · ' + r.score / 10 + '/10' : ''}{' '}
                    {ep ? ' · Ep. ' + ep : ''}
                  </small>
                  <WaySelect
                    label="Change status"
                    value={r.status}
                    options={[
                      ...statuses.map((s) => ({
                        value: s,
                        label: labels[s],
                        disabled: m.isPending,
                      })),
                      {
                        value: '',
                        label: 'Remove from list',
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
        </div>
      </div>
    </>
  );
}
