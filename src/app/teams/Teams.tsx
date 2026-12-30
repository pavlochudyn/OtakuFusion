'use client';
import { StudioLogo } from '@/components/ui/StudioLogo';
import { WaySelect } from '@/components/ui/WaySelect';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';
import { useTransition } from 'react';
import {
  ArrowUpRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Search,
  UsersRound,
} from 'lucide-react';
import { Card } from '@/features/catalog/ui/Card/Card';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import './teams.scss';
interface Props {
  rows: {
    name: string;
    titles: number;
    works: { total: number; items: AnimeInfo[] } | null;
  }[];
  q: string;
  sort: string;
  page: number;
  pages: number;
  total: number;
  selected: string;
  failed: boolean;
}
export function Teams({
  rows,
  q,
  sort,
  page,
  pages,
  total,
  selected,
  failed,
}: Props) {
  const { t } = useTranslation('common'),
    router = useRouter();
  const [busy, start] = useTransition();
  const team = rows[0];
  const url = (p: number, s = sort) =>
    '/teams?' +
    new URLSearchParams({
      ...(selected ? { team: selected } : { q }),
      sort: s,
      page: String(p),
    });
  const count = selected
    ? Math.max(1, Math.ceil((team?.works?.total ?? 0) / 24))
    : pages;
  // The same poster can appear under multiple teams. Use a consistent loading policy per URL.
  const visiblePosters = new Set(
    rows
      .slice(0, selected ? 1 : 2)
      .flatMap(
        (row) =>
          row.works?.items
            .slice(0, selected ? 7 : 4)
            .map((item) => item.poster) ?? []
      )
  );
  const titles = (x: Props['rows'][number]) =>
    !x.works ? (
      <button onClick={() => router.refresh()}>{t('browse.retry')}</button>
    ) : x.works.items.length ? (
      <div className="av-works">
        {x.works.items.map((a) => (
          <Card
            posterEager={visiblePosters.has(a.poster)}
            key={a.id}
            anime={a}
          />
        ))}
      </div>
    ) : (
      <p>{t('community.noWorks')}</p>
    );
  return (
    <div className="av-teams" aria-busy={busy}>
      {selected && (
        <Link href="/teams">
          <ArrowLeft size={16} />
          {t('nav.teams')}
        </Link>
      )}
      <h1>
        <UsersRound />
        {selected ? (team?.name ?? selected) : t('nav.teams')}
        <small>{selected ? team?.titles : total}</small>
      </h1>
      <form action="/teams" method="get">
        {!selected && (
          <label>
            <Search size={18} />
            <input
              aria-label={t('community.find')}
              name="q"
              maxLength={100}
              defaultValue={q}
              placeholder={t('community.find')}
            />
            <button type="submit">{t('community.search')}</button>
          </label>
        )}
        <WaySelect
          label={t('browse.sort')}
          value={sort}
          onChange={(v) => start(() => router.push(url(1, v)))}
          options={(selected
            ? ['score', 'year', 'updated', 'title']
            : ['titles', 'title']
          ).map((k) => ({ value: k, label: t('community.' + k) }))}
        />
      </form>
      {failed ? (
        <p role="alert">
          {t('search.unavailable')}{' '}
          <button onClick={() => router.refresh()}>{t('browse.retry')}</button>
        </p>
      ) : !rows.length ? (
        <Link href="/teams">
          {t('search.noMatches')} · {t('browse.reset')}
        </Link>
      ) : selected ? (
        <>
          <p>
            {t('community.linked')} · {team.works?.total ?? '—'}
          </p>
          <h2 className="sr-only">{t('community.titles')}</h2>
          {titles(team)}
        </>
      ) : (
        <div className="av-directory">
          {rows.map((x) => (
            <section key={x.name}>
              <Link href={'/teams?team=' + encodeURIComponent(x.name)}>
                <StudioLogo name={x.name} size={46} />
                <span role="heading" aria-level={2}>
                  {x.name}
                  <small>
                    {t('community.titles')} · {x.titles}
                  </small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
              {titles(x)}
            </section>
          ))}
        </div>
      )}
      {!failed && !!rows.length && (page > 1 || count > 1) && (
        <nav>
          {page > 1 && (
            <Link href={url(page - 1)} aria-label={t('actions.previous')}>
              <ChevronLeft />
            </Link>
          )}
          {page} / {count}
          {page < count && (
            <Link href={url(page + 1)} aria-label={t('actions.next')}>
              <ChevronRight />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
