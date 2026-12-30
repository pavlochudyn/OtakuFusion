import { Suspense } from 'react';
import { isKnownGenre } from '@/shared/data/genre-hub';
import { genreFromSlug } from '@/shared/utils/genre-slug';
import { GenreHubContent } from './_components/GenreHubContent';
import { GenreHubSkeleton } from './_components/GenreHubSkeleton';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ gender: string }>;
}) {
  const genre = genreFromSlug((await params).gender);
  return isKnownGenre(genre)
    ? { title: `${genre} anime`, description: `Popular, new and top rated ${genre} anime.` }
    : {};
}

export default async function GenreHubPage({
  params,
}: {
  params: Promise<{ gender: string }>;
}) {
  const { gender } = await params;

  return (
    <Suspense key={gender} fallback={<GenreHubSkeleton />}>
      <GenreHubContent slug={gender} />
    </Suspense>
  );
}
