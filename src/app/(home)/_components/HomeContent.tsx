import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { defaultCatalog, isRefresh } from '@/server/public-media';
import { startHomeFeeds } from '@/server/home';
import { HomeBelowFold } from './HomeBelowFold';

export async function HomeContent() {
  const feeds = startHomeFeeds();
  // Prime the default SSR query once during static generation, never on a user visit.
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) {
    await defaultCatalog().catch(() => undefined);
  }
  if (isRefresh()) await Promise.all(Object.values(feeds));
  return <HomeBelowFold feeds={feeds} />;
}
