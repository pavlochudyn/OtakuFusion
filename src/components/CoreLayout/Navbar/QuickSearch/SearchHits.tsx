'use client';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import { RemoteImage } from '@/components/ui/RemoteImage';
import type { useAnimeSearchQuery } from '@/hooks/queries';

export type SearchHit = NonNullable<
  ReturnType<typeof useAnimeSearchQuery>['data']
>[number];

export function SearchHits({
  items,
  active,
  onHover,
  onOpen,
}: {
  items: SearchHit[];
  active: number;
  onHover: (index: number) => void;
  onOpen: () => void;
}) {
  const { t } = useTranslation('common');
  return (
    <div role="listbox" id="av-hits" aria-label={t('search.aria')}>
      {items.map((x, i) => (
        <Link
          role="option"
          aria-selected={active === i}
          id={'hit-' + i}
          key={x.id}
          prefetch={active === i}
          onMouseEnter={() => onHover(i)}
          href={'/watch/' + x.id}
          onClick={onOpen}
        >
          {x.poster && (
            <RemoteImage
              src={x.poster}
              width={44}
              height={62}
              alt=""
              decoding="async"
            />
          )}
          <div>
            <b>{x.title}</b>
            <small>
              {[x.titleUk, x.japanese_title].find((v) => v && v !== x.title)}
            </small>
            <small>
              {[
                x.tvInfo.showType,
                x.year,
                x.tvInfo.episodeTotal &&
                  t('search.ep', { number: x.tvInfo.episodeTotal }),
                x.teams?.length ? t('nav.ua') : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
          </div>
          {!!x.score && <em>★ {x.score / 10}</em>}
        </Link>
      ))}
    </div>
  );
}
