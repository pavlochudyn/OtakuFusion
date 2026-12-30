import { SpecialPage } from '@/features/discover/ui/SpecialPage';
import { notFound } from 'next/navigation';
import {
  DISCOVER_NAV_SECTIONS,
  isDiscoverSection,
} from '@/shared/data/discover-nav';
import '@/features/catalog/ui/genre-hub/genre-browse-layout.scss';
import { DiscoverBrowseContent } from './_components/DiscoverBrowseContent';

export const revalidate = 300;
export const dynamicParams = false;
export function generateStaticParams() {
  return DISCOVER_NAV_SECTIONS.map(({ id }) => ({ section: id }));
}
const pages: Record<string, { title: string; description: string }> = {
  movies: { title: 'Anime movies', description: 'Popular anime films.' },
  tv: { title: 'Anime TV series', description: 'Popular anime series.' },
  upcoming: {
    title: 'Upcoming anime',
    description: 'Announced anime that has not aired yet.',
  },
  top: {
    title: 'Top rated anime',
    description: 'Anime with the highest AniList scores.',
  },
  new: {
    title: 'New anime and release calendar',
    description: 'Fresh releases and the episode calendar for the week.',
  },
  popular: {
    title: 'Popular anime',
    description: 'What people watch most, ranked by AniList popularity.',
  },
  simulcast: {
    title: 'Airing anime',
    description: 'Series that are on air this season.',
  },
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return pages[(await params).section] ?? {};
}
export default async function DiscoverSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  if (section === 'new' || section === 'top')
    return <SpecialPage section={section} />;
  if (!isDiscoverSection(section)) {
    notFound();
  }

  return (
    <div className="genre-browse-page">
      <DiscoverBrowseContent sectionId={section} />
    </div>
  );
}
