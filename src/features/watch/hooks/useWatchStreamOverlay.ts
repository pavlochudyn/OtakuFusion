import { useMemo } from 'react';

interface UseWatchStreamOverlayInput {
  playerShellPending: boolean;
  streamBuffering: boolean;
  streamUrl: string | null;
  streamResolveAttempted: boolean;
  catalogError: string | null | undefined;
  streamError: string | null | undefined;
}

export function useWatchStreamOverlay({
  playerShellPending,
  streamBuffering,
  streamUrl,
  streamResolveAttempted,
  catalogError,
  streamError,
}: UseWatchStreamOverlayInput) {
  return useMemo((): { title: string; subtitle: string } | null => {
    if (playerShellPending || streamBuffering || streamUrl) return null;

    const catalogErr = catalogError?.trim();
    if (catalogErr) {
      return {
        title: 'Could not load this title.',
        subtitle: catalogErr,
      };
    }

    if (!streamResolveAttempted) return null;

    const resolveErr = streamError?.trim();
    if (resolveErr) {
      return {
        title: 'This player is currently unavailable.',
        subtitle: resolveErr,
      };
    }

    return {
      title: 'This player is currently unavailable.',
      subtitle:
        'Please try another episode, change server or provider, or try again later.',
    };
  }, [
    playerShellPending,
    streamBuffering,
    streamUrl,
    streamResolveAttempted,
    catalogError,
    streamError,
  ]);
}
