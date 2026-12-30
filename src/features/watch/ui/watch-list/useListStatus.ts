import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import type { Snapshot, Status } from '../../lib/list';

/** Status and score of one title in the viewer's list, with instant updates. */
export function useListStatus(animeId: string, onSignedOut: () => void) {
  const { user, isLoading } = useAuth();
  const client = useQueryClient();
  const key = ['status', animeId, user?.id ?? 'guest'];
  async function request(
    method: string,
    status?: Status | number | null,
    signal?: AbortSignal
  ): Promise<Snapshot> {
    const res = await fetch('/api/list/' + encodeURIComponent(animeId), {
      method,
      signal,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body:
        typeof status === 'number'
          ? JSON.stringify({ score: status })
          : status
            ? JSON.stringify({ status })
            : undefined,
    });
    if (res.status === 401) onSignedOut();
    if (!res.ok) throw Error('list');
    return res.json();
  }
  const q = useQuery({
    queryKey: key,
    enabled: !isLoading && !!user,
    queryFn: ({ signal }) => request('GET', null, signal),
    staleTime: 15000,
  });
  const mutation = useMutation({
    mutationFn: (s: Status | number | null) =>
      request(s !== null ? 'PUT' : 'DELETE', s),
    onMutate: async (s) => {
      await client.cancelQueries({ queryKey: key });
      const old = client.getQueryData<Snapshot>(key);
      if (old && typeof s !== 'number') {
        const counts = { ...old.counts };
        if (old.mine) counts[old.mine]--;
        if (s) counts[s]++;
        client.setQueryData(key, { ...old, mine: s, counts });
      }
      return { old, key };
    },
    onError: (_, __, ctx) => {
      if (ctx?.old) client.setQueryData(ctx.key, ctx.old);
    },
    onSuccess: (result, _, ctx) => {
      client.setQueryData(ctx.key, result);
      void client.invalidateQueries(
        { queryKey: ['ani-sync'] },
        { cancelRefetch: false }
      );
      void client.invalidateQueries({ queryKey: ['shelf'] });
      void client.invalidateQueries({
        queryKey: ['status', animeId],
        refetchType: 'none',
      });
    },
  });
  return { user, isLoading, query: q, mutation };
}
