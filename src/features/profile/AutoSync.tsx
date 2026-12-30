'use client';
import { Button } from '@/components/ui/Button';
import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { signIn } from 'next-auth/react';
type State = {
  enabled: boolean;
  more?: boolean;
  changed?: boolean;
  skipped?: boolean;
  deferred?: boolean;
};
async function send(auto: string): Promise<State> {
  const res = await fetch('/api/anilist/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ auto }),
  });
  if (!res.ok)
    throw Error(
      res.status === 401
        ? 'Reconnect AniList'
        : 'Sync paused. Retrying in one minute.'
    );
  return res.json();
}
function useSync(worker: boolean) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ['ani-sync', user?.id, user?.anilistId];
  async function run(op: string) {
    const data = await send(op);
    if (data.changed)
      for (const name of ['status', 'shelf'])
        void client.invalidateQueries({ queryKey: [name] });
    return data;
  }
  const q = useQuery({
    queryKey: key,
    enabled: worker && !!user?.anilistId,
    queryFn: async () => {
      try {
        return await run('tick');
      } catch (e) {
        if (!client.getQueryData(key))
          client.setQueryData(key, await send('state'));
        throw e;
      }
    },
    retry: false,
    refetchInterval: (q) =>
      q.state.error
        ? 60000
        : q.state.data?.more
          ? 3200
          : q.state.data?.enabled
            ? 60000
            : false,
  });
  const m = useMutation({
    mutationFn: run,
    onSuccess: (data) => {
      client.setQueryData(key, data);
      if (data.more) void client.invalidateQueries({ queryKey: key });
    },
  });
  return { q, m };
}
export function SyncWorker() {
  const client = useQueryClient();
  useSync(true);
  useEffect(() => {
    const refresh = () => {
      for (const name of ['ani-sync', 'status', 'shelf'])
        void client.invalidateQueries(
          { queryKey: [name] },
          { cancelRefetch: false }
        );
    };
    window.addEventListener('way-list-change', refresh);
    return () => window.removeEventListener('way-list-change', refresh);
  }, [client]);
  return null;
}
export function AutoSync() {
  const { q, m } = useSync(false);
  const enabled = q.data?.enabled;
  const error = m.error || q.error;
  return (
    <div>
      <p>
        Two-way sync imports public AniList statuses, progress and scores,
        replacing matching local entries on first sync. Future edits here are
        sent while Aniway is open. Imported titles may appear on your public
        profile. Private entries, rewatches and deletions are skipped.
      </p>
      <Button
        type="button"
        disabled={m.isPending || q.isFetching || enabled === undefined}
        onClick={() => m.mutate(enabled ? 'disable' : 'enable')}
      >
        {enabled ? 'Disable' : 'Enable'} automatic sync
      </Button>
      {enabled && (
        <Button
          type="button"
          disabled={m.isPending || q.isFetching || enabled === undefined}
          onClick={() => m.mutate('pull')}
        >
          Sync now
        </Button>
      )}
      <p role="status">
        {error?.message ??
          (q.data?.deferred
            ? 'One title will retry in five minutes'
            : q.data?.skipped
              ? 'Skipped protected entry'
              : enabled
                ? q.data?.more
                  ? 'Syncing…'
                  : 'Automatic sync on'
                : 'Automatic sync off')}
      </p>
      {error?.message === 'Reconnect AniList' && (
        <Button
          type="button"
          onClick={() => signIn('anilist', { redirectTo: '/profile/manage' })}
        >
          Reconnect AniList
        </Button>
      )}
    </div>
  );
}
