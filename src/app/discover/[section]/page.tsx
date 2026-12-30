import { SpecialPage } from '@/features/discover/SpecialPage';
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
    <div className="mt-[80px] min-h-[50vh] px-4 pb-16 md:px-6 lg:px-10">
      <div className="genre-browse-page">
        <DiscoverBrowseContent sectionId={section} />
      </div>
    </div>
  );
}
