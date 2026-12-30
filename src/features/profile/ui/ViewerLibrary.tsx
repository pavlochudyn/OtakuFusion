'use client';
import { RetryButton } from '@/components/ui/RetryButton';

import { scopeKey } from '@/features/watch/lib/progress-owner';

import { MagneticGroup } from './Indicator';
import { ProfileSkeleton } from './ProfileSkeleton';
import { Shelf } from './shelf/Shelf';
import { WaySelect } from '@/components/ui/WaySelect';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState, useSyncExternalStore, useMemo } from 'react';
import {
  Bookmark,
  History,
  Search,
  LibraryBig,
  ArrowUpRight,
} from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { useAuth } from '@/context/AuthContext';
import { useFavoritesQuery } from '@/hooks/useFavorites';
import { withNextQuery } from '@/features/auth/lib/safe-next-path';
import {
  CONTINUE_WATCHING_STORAGE_KEY,
  parseContinueWatchingList,
} from '@/features/watch/lib/continue-watching-list';
import { ContinueWatchingCard } from '@/features/watch/ui/ContinueWatchingSection/ContinueWatchingCard';
import '@/features/watch/ui/ContinueWatchingSection/ContinueWatchingSection.scss';
import { Card } from '@/features/catalog/ui/Card/Card';
import { libraryItems } from '../lib/library';
import './ViewerLibrary.scss';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener('continueWatchingUpdated', onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener('continueWatchingUpdated', onChange);
  };
}
function readProgress() {
  try {
    return localStorage.getItem(scopeKey(CONTINUE_WATCHING_STORAGE_KEY)) ?? '';
  } catch {
    return '';
  }
}
export function ViewerLibrary({ embedded = false }: { embedded?: boolean }) {
  return (
    <LibraryPanel
      embedded={embedded}
      path={usePathname()}
      tab={useSearchParams().get('tab')}
    />
  );
}
export function LibraryPanel({
  embedded,
  path,
  tab,
}: {
  embedded: boolean;
  path: string;
  tab: string | null;
}) {
  const { t } = useTranslation('common');
  const { user, isLoading } = useAuth();
  const lists =
    (!!user || isLoading) && ((!embedded && !tab) || tab === 'lists');
  const saved = !lists && (embedded ? tab !== 'history' : tab === 'favorites');
  const [query, change] = useState('');
  const [alpha, sort] = useState(false);
  const raw = useSyncExternalStore(subscribe, readProgress, () => null);
  const history = useMemo(() => parseContinueWatchingList(raw), [raw]);
  const favorites = useFavoritesQuery(Boolean(user) && saved);
  const watched = libraryItems(history, query, alpha);
  const liked = libraryItems(favorites.data ?? [], query, alpha);
  const count = saved ? liked.length : watched.length;
  const locked = saved && !user;
  const loading = lists
    ? false
    : saved
      ? isLoading || Boolean(user && favorites.isLoading)
      : raw === null;
  const failed = saved && user && favorites.isError && !favorites.data;
  const login = withNextQuery('/auth/login', path + '?tab=favorites');
  // Inside the profile the user name is already the page heading.
  const Heading = embedded ? 'h2' : 'h1';
  return (
    <section className={'av-library' + (embedded ? ' embedded' : '')}>
      <header>
        <Heading>
          <LibraryBig />
          {t('library.name')}
        </Heading>
        <Link href="/anime">
          {t('nav.catalog')}
          <ArrowUpRight size={16} />
        </Link>
      </header>
      <MagneticGroup label={t('library.name')}>
        {(user || lists) && (
          <Link
            scroll={false}
            aria-current={lists ? 'page' : undefined}
            href={path + '?tab=lists'}
          >
            {t('lists.mine')}
          </Link>
        )}
        <Link
          href={path + '?tab=history'}
          scroll={false}
          aria-current={!lists && !saved ? 'page' : undefined}
        >
          <History size={17} />
          {t('home.continueWatching')}
        </Link>
        <Link
          href={path + '?tab=favorites'}
          scroll={false}
          aria-current={saved ? 'page' : undefined}
        >
          <Bookmark size={17} />
          {t('profile.favorites')}
        </Link>
      </MagneticGroup>
      {loading ? (
        <ProfileSkeleton
          pane={saved ? 'favorites' : lists ? 'lists' : 'history'}
          body
        />
      ) : locked ? (
        <div className="av-empty">
          <Bookmark />
          <p>{t('profile.favoritesSignIn')}</p>
          <Link href={login}>{t('auth.logIn')}</Link>
        </div>
      ) : failed ? (
        <div className="av-empty" role="alert">
          {t('profile.favoritesLoadError')}
          <RetryButton busy={favorites.isFetching} retry={favorites.refetch}>
            {t('browse.retry')}
          </RetryButton>
        </div>
      ) : (
        <>
          <div className="av-library-tools">
            <label>
              <Search size={17} />
              <input
                aria-label={t('library.filter')}
                placeholder={t('library.filter')}
                type="search"
                value={query}
                onChange={(e) => change(e.target.value)}
              />
            </label>
            <WaySelect
              label={t('browse.sort')}
              value={alpha ? 'az' : 'default'}
              onChange={(v) => sort(v === 'az')}
              options={[
                {
                  value: 'default',
                  label: t(saved ? 'library.original' : 'library.recent'),
                },
                { value: 'az', label: 'A – Z' },
              ]}
            />
          </div>
          {lists ? (
            <Shelf query={query} alpha={alpha} history={history} />
          ) : (
            <>
              <p role="status">
                {t(saved ? 'profile.favorites' : 'library.device')} · {count}
              </p>
              {!count ? (
                <div className="av-empty">
                  <LibraryBig />
                  <p>
                    {t(
                      query
                        ? 'search.noMatches'
                        : saved
                          ? 'profile.favoritesEmptyTitle'
                          : 'library.empty'
                    )}
                  </p>
                  {query ? (
                    <button onClick={() => change('')}>
                      {t('browse.reset')}
                    </button>
                  ) : (
                    <Link href="/anime">{t('nav.catalog')}</Link>
                  )}
                </div>
              ) : saved ? (
                <div className="av-saved-grid">
                  {liked.map((anime) => (
                    <Card key={anime.id} anime={anime} />
                  ))}
                </div>
              ) : (
                <div className="av-history-grid">
                  {watched.map((item) => (
                    <ContinueWatchingCard key={item.id} item={item} />
                  ))}
                </div>
              )}{' '}
            </>
          )}
        </>
      )}
    </section>
  );
}
