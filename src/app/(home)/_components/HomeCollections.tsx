'use client';
import { Suspense, use } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import { RemoteImage } from '@/components/ui/RemoteImage';
import type { HomeFeeds } from '@/server/home';

function Posters({ source }: { source: HomeFeeds['movies'] }) {
  const list = use(source);
  return (
    <span>
      {list.map((x) => (
        <RemoteImage key={x.id} src={x.poster} width={90} height={135} alt="" />
      ))}
    </span>
  );
}

export function HomeCollections({ feeds }: { feeds: HomeFeeds }) {
  const { t } = useTranslation('common');
  return (
    <section className="av-stacks">
      <h2>{t('audit.collections')}</h2>
      <div>
        {[
          {
            title: t('nav.top'),
            list: feeds.ranked,
            href: '/discover/top',
          },
          {
            title: t('nav.movies'),
            list: feeds.movies,
            href: '/anime?format=MOVIE',
          },
          {
            title: t('home.latestCompleted'),
            list: feeds.latestCompleted,
            href: '/anime?sort=END_DATE_DESC&status=FINISHED',
          },
          {
            title: t('browse.FAVOURITES_DESC'),
            list: feeds.mostFavorite,
            href: '/anime?sort=FAVOURITES_DESC',
          },
        ].map(({ title, list, href }) => (
          <Link href={href} key={href}>
            <Suspense fallback={<span className="way-bone" />}>
              <Posters source={list} />
            </Suspense>{' '}
            {title} ↗
          </Link>
        ))}
      </div>
    </section>
  );
}
