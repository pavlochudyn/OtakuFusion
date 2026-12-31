'use client';
import { Suspense, use, useState } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { TitleLink } from '@/components/ui/TitleLink';
import { PanelBone, TalkBones } from './HomeSkeleton';
import { SlideArt } from '@/components/ui/SlideArt';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { Shuffle, ArrowRight, MessageSquare, CalendarDays } from 'lucide-react';
import type { HomeFeeds } from '@/server/home';
interface Comment {
  id: string;
  author: string;
  animeId: string;
  created: string;
  excerpt: string;
  rating: number | null;
}
type Props = { source: HomeFeeds['featured'] };
function RandomPick({ source }: Props) {
  const data = use(source);
  const { t } = useTranslation('common');
  const pool = data.spotlights;
  // The hero already shows the first six titles.
  const [index, set] = useState(6);
  const pick = pool[index] ?? pool[0];

  if (!pick)
    return (
      <section className="av-missing">
        <Link href="/anime">{t('browse.all')} ↗</Link>
      </section>
    );
  return (
    <section>
      <header>
        <h2>{t('nav.random')}</h2>
        <button
          aria-label={t('nav.random')}
          disabled={pool.length < 2}
          onClick={() =>
            set(
              ((pool[index] ? index : 0) +
                1 +
                Math.floor(Math.random() * (pool.length - 1))) %
                pool.length
            )
          }
        >
          <Shuffle size={17} />
        </button>
      </header>
      <TitleLink className="av-random" href={'/watch/' + pick.id}>
        {(pick.heroImageUrl || pick.poster) && (
          <SlideArt priority src={pick.heroImageUrl || pick.poster} />
        )}
        <b key={pick.id}>
          {pick.title} <ArrowRight size={17} />
        </b>
      </TitleLink>
    </section>
  );
}
function TalkLinks({ source }: Props) {
  const data = use(source);
  return (
    <>
      {' '}
      {data.trending.slice(0, 3).map((x) => (
        <TitleLink
          className="av-talk"
          key={x.id}
          href={'/watch/' + x.id + '#discussion'}
        >
          {x.poster && (
            <RemoteImage width={34} height={46} src={x.poster} alt="" />
          )}
          {x.title}
          <ArrowRight size={16} />
        </TitleLink>
      ))}
    </>
  );
}
export function HomePanels({ source }: Props) {
  const { t, i18n } = useTranslation('common');
  const { data: comments, isError } = useQuery<Comment[]>({
    queryKey: ['recent-discussion'],
    staleTime: 60000,
    queryFn: async ({ signal }) => {
      const r = await fetch('/api/community/latest', { signal });
      if (!r.ok) throw Error();
      return r.json();
    },
    retry: false,
  });
  return (
    <>
      <div className="av-duo">
        <Suspense fallback={<PanelBone />}>
          <RandomPick source={source} />
        </Suspense>
        <section>
          <header>
            <h2>{t('audit.latest')}</h2>
            <MessageSquare size={18} />
          </header>
          {!comments && !isError ? (
            <TalkBones />
          ) : comments?.length ? (
            <div className="av-latest">
              {comments.map((c) => (
                <TitleLink key={c.id} href={'/watch/' + c.animeId + '#discussion'}>
                  <b>
                    {c.author} {c.rating && '★ ' + c.rating + '/10'}
                  </b>
                  <time>
                    {new Date(c.created).toLocaleDateString(i18n.language)}
                  </time>
                  <p>{c.excerpt}</p>
                </TitleLink>
              ))}
            </div>
          ) : (
            <>
              <p>
                {isError ? t('community.unavailable') : t('community.empty')}
              </p>
              <Suspense fallback={<TalkBones />}>
                <TalkLinks source={source} />
              </Suspense>
            </>
          )}
        </section>
      </div>
      <Link className="av-calendar" href="/discover/new">
        <CalendarDays size={20} />
        {t('nav.schedule')}
        <ArrowRight size={18} />
      </Link>
    </>
  );
}
