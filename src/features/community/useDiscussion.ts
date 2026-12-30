import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchWithRefresh } from '@/lib/fetchWithRefresh';
import type { Thread } from './contracts';

/** Comments of one title together with posting, voting and reporting. */
export function useDiscussion(animeId: string) {
  const { user } = useAuth();
  const [tab, choose] = useState('all'),
    [page, go] = useState(1),
    [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [reporting, setReporting] = useState(''),
    [reported, setReported] = useState<string[]>([]);
  const params = new URLSearchParams({ animeId, tab, page: String(page) });
  const { data, isError, isPending, isFetching, refetch } = useQuery<Thread>({
    queryKey: ['discussion', animeId, tab, page, user?.username ?? null],
    queryFn: async ({ signal }) => {
      const res = await fetch('/api/discussion?' + params, {
        signal,
        cache: 'no-store',
      });
      if (!res.ok) throw Error();
      return res.json();
    },
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  function switchTo(next: string) {
    choose(next);
    go(1);
    warn('');
  }
  async function submit(method: string, fields: Record<string, unknown>) {
    if (busy) return false;
    wait(true);
    warn('');
    try {
      const response = await fetchWithRefresh('/api/discussion', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ animeId, ...fields }),
      });
      if (!response.ok) {
        warn(
          response.status === 429
            ? 'slow'
            : response.status === 401
              ? 'login'
              : 'unavailable'
        );
        return false;
      }
      if (method === 'POST') switchTo('all');
      if (method === 'DELETE' && data?.items.length === 1 && page > 1)
        go(page - 1);
      await refetch();
      return true;
    } catch {
      warn('unavailable');
      return false;
    } finally {
      wait(false);
    }
  }
  async function report(id: string, reason: string) {
    if (busy) return;
    wait(true);
    warn('');
    try {
      const res = await fetchWithRefresh('/api/discussion/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, reason }),
      });
      if (res.ok) {
        setReported((old) => [...old, id]);
        setReporting('');
      } else warn(res.status === 401 ? 'login' : 'unavailable');
    } catch {
      warn('unavailable');
    } finally {
      wait(false);
    }
  }
  return {
    user,
    tab,
    switchTo,
    page,
    go,
    busy,
    error,
    submit,
    report,
    reporting,
    setReporting,
    reported,
    data,
    isError,
    isPending,
    isFetching,
    refetch,
  };
}
