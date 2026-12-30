'use client';
import { WatchPlayProvider } from '@/features/watch/ui/watch-play/WatchPlayProvider';
import { UnifiedWatch } from '@/features/watch/ui/watch-play/UnifiedWatch';
export default function WatchPlayPageClient({
  animeId,
  autoStart = true,
}: {
  animeId: string;
  autoStart?: boolean;
}) {
  return (
    <WatchPlayProvider key={animeId} animeId={animeId}>
      <UnifiedWatch autoStart={autoStart} />
    </WatchPlayProvider>
  );
}
