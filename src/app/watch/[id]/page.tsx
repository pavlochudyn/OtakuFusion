import { Suspense } from 'react';
import { watchMetadata } from '@/server/watch-metadata';
import { WatchMetadata } from '@/features/watch/hooks/useWatchAnime/WatchMetadata';
import { buildWatchPageMetadata } from '@/features/watch/lib/build-watch-page-metadata';

import WatchPlayPageClient from './play/WatchPlayPageClient';

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ep?: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const animeId = id?.trim() ?? '';
  try {
    const meta = await watchMetadata(animeId);
    if (!meta) return { title: 'Аніме' };
    const data = meta.results.data;
    return buildWatchPageMetadata({
      title: data?.title ?? 'Аніме',
      titleUk: data?.titleUk,
      description: data?.animeInfo?.Overview,
      poster: data?.poster,
    });
  } catch {
    return { title: 'Аніме' };
  }
}

export default async function WatchSeriesPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { ep } = await searchParams;
  const animeId = id?.trim() ?? '';
  return (
    <WatchMetadata value={watchMetadata(animeId)}>
      <Suspense fallback={null}>
        <WatchPlayPageClient animeId={animeId} autoStart={Boolean(ep)} />
      </Suspense>
    </WatchMetadata>
  );
}
