import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';

export type Notice = {
  id: string;
  title: string;
  episode: number;
  animeId: number;
  read: boolean;
  airedAt: string;
};
type Inbox = {
  items: Notice[];
  enabled: boolean;
  subscriptions: number[];
  unread: number;
  more: boolean;
  delayed: boolean;
};
const endpoint = '/api/notifications';
export function useInbox(before = '') {
  const { user } = useAuth(),
    client = useQueryClient();
  const key = ['alerts', user?.id];
  const q = useQuery({
    queryKey: [...key, before],
    enabled: !!user,
    staleTime: 60000,
    refetchInterval: before ? false : 300000,
    queryFn: async (): Promise<Inbox> => {
      const r = await fetch(endpoint + '?before=' + encodeURIComponent(before));
      if (!r.ok) throw Error();
      return r.json();
    },
  });
  const m = useMutation({
    mutationFn: async (input: object) => {
      const r = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!r.ok) throw Error();
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  return { q, m, user };
}
