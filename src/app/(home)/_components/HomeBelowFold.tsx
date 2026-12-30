'use client';
import { Suspense, use } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import { ContinueWatchingSection } from '@/features/watch/ui/ContinueWatchingSection/ContinueWatchingSection';
import type { HomeFeeds } from '@/server/home';
import { HomeCollections } from './HomeCollections';
import { HomeHero } from './HomeHero';
import { HomePanels } from './HomePanels';
import { HomeShelf } from './HomeShelf';
import { HeroBone, Reserve } from './HomeSkeleton';

function Row({
  source,
  ...props
}: {
  source: HomeFeeds['topAiring'] | HomeFeeds['featured'];
  title: string;
  href: string;
  wide?: boolean;
}) {
  const data = use<Awaited<typeof source>>(source);
  return (
    <HomeShelf {...props} items={Array.isArray(data) ? data : data.trending} />
  );
}
export function HomeBelowFold({ feeds }: { feeds: HomeFeeds }) {
  const { t } = useTranslation('common');
  return (
    <div className="av-home">
      <Suspense fallback={<HeroBone />}>
        <HomeHero feeds={feeds} />
      </Suspense>
      <div className="av-feed">
        <Suspense fallback={<Reserve wide />}>
          <Row
            wide
            title={t('nav.new')}
            source={feeds.topAiring}
            href="/anime?status=RELEASING&sort=START_DATE_DESC"
          />
        </Suspense>
        <ContinueWatchingSection />
        <HomePanels source={feeds.featured} />
        <Suspense fallback={<Reserve />}>
          <Row
            title={t('nav.upcoming')}
            source={feeds.latestEpisode}
            href="/anime?status=NOT_YET_RELEASED"
          />
        </Suspense>
        <Suspense fallback={<Reserve />}>
          <Row
            title={t('browse.TRENDING_DESC')}
            source={feeds.featured}
            href="/anime?sort=TRENDING_DESC"
          />
        </Suspense>
        <Suspense fallback={<Reserve />}>
          <Row
            title={t('browse.ua')}
            source={feeds.ukrainian}
            href="/anime?uk=true"
          />
        </Suspense>
        <HomeCollections feeds={feeds} />
      </div>
    </div>
  );
}
