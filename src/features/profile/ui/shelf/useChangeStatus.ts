import { useMutation, useQueryClient } from '@tanstack/react-query';

/** Moves a title to another list. An empty status removes it. */
export function useChangeStatus() {
  const client = useQueryClient();
  return useMutation({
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
}
