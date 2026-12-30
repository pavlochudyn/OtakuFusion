import type { Metadata } from 'next';
import { pageMetadata } from '@/config/page-meta';
import { Suspense } from 'react';
import { SearchView } from './_components/SearchView';
import { SearchSkeleton } from '@/components/ui/Skeleton/SearchSkeleton';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ keyword?: string | string[] }>;
}): Promise<Metadata> {
  const { keyword } = await searchParams;
  const query = typeof keyword === 'string' ? keyword.trim().slice(0, 60) : '';
  return {
    ...pageMetadata('search'),
    ...(query && { title: `«${query}»` }),
    // Endless result pages do not belong in a search engine.
    robots: query ? { index: false, follow: true } : undefined,
  };
}
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ keyword?: string }>;
}) {
  const { keyword = '' } = await searchParams;

  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchView key={keyword} initialKeyword={keyword} />
    </Suspense>
  );
}
