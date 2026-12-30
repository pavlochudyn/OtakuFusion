'use client';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { localizeGenreName } from '@/i18n/localize-genre';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';

export function HomeNewsCard({
  anime: x,
  eager,
}: {
  anime: AnimeInfo;
  eager: boolean;
}) {
  const { t } = useTranslation('common');
  return (
    <Link className="av-news" href={'/watch/' + x.id}>
      {x.poster && (
        <RemoteImage
          src={x.poster}
          loading={eager ? 'eager' : 'lazy'}
          width={132}
          height={198}
          sizes="264px"
          alt=""
        />
      )}
      <div>
        <b>{x.title}</b>
        <small>
          {[
            x.tvInfo?.showType,
            x.tvInfo?.releaseDate,
            x.tvInfo?.episodeTotal && x.tvInfo.episodeTotal + ' ep',
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        <small>
          {x.genres
            ?.slice(0, 2)
            .map((g) => localizeGenreName(g, t))
            .join(' · ')}
        </small>
        <strong>
          {x.tvInfo?.rating ? '★ ' + x.tvInfo.rating : ''}
          {x.teams?.length ? ' · UA' : ''}
        </strong>
      </div>
    </Link>
  );
}
