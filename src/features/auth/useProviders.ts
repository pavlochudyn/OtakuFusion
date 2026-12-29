'use client';
import { useQuery } from '@tanstack/react-query';
import { getProviders } from 'next-auth/react';
export function useProviders() {
  const { data, isPending } = useQuery({
    queryKey: ['auth', 'providers'],
    queryFn: async () => {
      const p = await getProviders();
      return { google: !!p?.google, anilist: !!p?.anilist };
    },
    staleTime: 60000,
  });
  return {
    enabled: (id: string) =>
      id === 'google' ? !!data?.google : !!data?.anilist,
    hint: isPending ? 'Checking…' : 'Not configured',
  };
}
