import { Suspense } from 'react';
import { watchMetadata } from '@/server/watch-metadata';
import { WatchMetadata } from '@/features/watch/hooks/useWatchAnime/WatchMetadata';
import { WEBSITE_NAME } from '@/config/website';
import { buildWatchPageMetadata } from '@/features/watch/lib/build-watch-page-metadata';

import WatchSeriesPageClient from './play/WatchPlayPageClient';

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ep?: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const animeId = id?.trim() ?? '';
  try {
    const meta = await watchMetadata(animeId);
    if (!meta) return { title: `Watch — ${WEBSITE_NAME}` };
    const data = meta.results.data;
    return buildWatchPageMetadata({
      title: data?.title ?? 'Anime',
      description: data?.animeInfo?.Overview,
      poster: data?.poster,
    });
  } catch {
    return { title: `Watch — ${WEBSITE_NAME}` };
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
        <WatchSeriesPageClient animeId={animeId} autoStart={Boolean(ep)} />
      </Suspense>
    </WatchMetadata>
  );
}
