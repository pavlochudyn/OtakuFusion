import { useEffect } from 'react';


interface UseWatchOppositePrefetchInput {
  animeId: string;
  animeInfo: unknown;
  animeInfoLoading: boolean;
  streamUrl: string | null;
  runDeferredOppositeProviderPrefetch: () => void;
}

export function useWatchOppositePrefetch({
  animeId,
  animeInfo,
  animeInfoLoading,
  streamUrl,
  runDeferredOppositeProviderPrefetch,
}: UseWatchOppositePrefetchInput): void {
  useEffect(() => {
    if (!animeInfo || animeInfoLoading) return;
    runDeferredOppositeProviderPrefetch();
  }, [
    animeInfo,
    animeInfoLoading,
    animeId,
    runDeferredOppositeProviderPrefetch,
  ]);

  useEffect(() => {
    if (!streamUrl) return;
    runDeferredOppositeProviderPrefetch();
  }, [streamUrl, animeId, runDeferredOppositeProviderPrefetch]);
}
