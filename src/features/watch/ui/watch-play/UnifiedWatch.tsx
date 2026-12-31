'use client';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { ErrorState } from '@/components/ui/states/ErrorState';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { Discussion } from '@/features/community/Discussion';
import { BANNER_SIZES } from '@/shared/utils/optimizable-image';
import { useWatchSpotlightArtwork } from '../../hooks/useWatchSpotlightArtwork';
import { TitleCast } from '../title-page/TitleCast';
import { TitleDetails } from '../title-page/TitleDetails';
import { TitleLinks } from '../title-page/TitleLinks';
import { TitleMedia } from '../title-page/TitleMedia';
import { TitleRating } from '../title-page/TitleRating';
import { TitleRecommendations } from '../title-page/TitleRecommendations';
import { TitleServices } from '../title-page/TitleServices';
import { TitleSummary } from '../title-page/TitleSummary';
import { TitleTeams } from '../title-page/TitleTeams';
import { useAniListStats } from '../watch-list/useAniListStats';
import { useWatchPlay } from './WatchPlayProvider';
import { WatchPlayShell } from './WatchPlayShell';
import './UnifiedWatch.scss';

export function UnifiedWatch({ autoStart }: { autoStart: boolean }) {
  const { watch, animeId } = useWatchPlay();
  const a = watch.animeInfo;
  const { data: art } = useWatchSpotlightArtwork(a);
  const { t, i18n } = useTranslation('common');
  const { data: community } = useAniListStats(animeId);
  const l = (key: string) => t('unified.' + key);
  const uk = i18n.language.startsWith('uk');
  if (!a)
    return watch.error ? (
      <ErrorState
        fullPage
        title={t('watch.titleLoadError')}
        message={t('watch.titleLoadHint')}
        onRetry={() => window.location.reload()}
      />
    ) : (
      <div className="av-watch" aria-busy="true">
        <div className="av-sky" />
      </div>
    );
  const title = (uk && a.titleUk) || a.title;
  const bg = a.backdrop || a.poster;
  const seasons = a.related_data.filter((x) =>
    a.seasonIds?.includes(x.data_id)
  );
  const related = a.related_data.filter(
    (x) => !a.seasonIds?.includes(x.data_id)
  );
  const score =
    community?.averageScore == null ? null : community.averageScore / 10;
  return (
    <article className="av-watch">
      <div className="av-sky">
        {bg?.startsWith('https://') && (
          <RemoteImage src={bg} alt="" fill priority sizes={BANNER_SIZES} />
        )}
      </div>
      <div className="av-wrap">
        <nav className="av-crumb">
          <Link href="/">Aniway</Link>
          <ChevronRight />
          <Link href="/anime">{l('anime')}</Link>
          <ChevronRight />
          <span>{title}</span>
        </nav>
        <div className="av-grid">
          <div className="av-rail">
            <TitleDetails
              anime={a}
              animeId={String(animeId)}
              title={title}
              episodeCount={watch.episodes?.length}
            />
            {seasons.length > 0 && (
              <TitleLinks
                heading={l('seasons')}
                count={seasons.length + 1}
                items={[a, ...seasons]}
                currentId={a.id}
              />
            )}
            {!!a.characters?.length && <TitleCast characters={a.characters} />}
            {!!related.length && (
              <TitleLinks heading={l('related')} items={related.slice(0, 4)} />
            )}
          </div>
          <div className="av-core">
            <TitleSummary
              key={animeId}
              anime={a}
              title={title}
              community={community}
            />
            <div id="player">
              <WatchPlayShell
                key={animeId}
                art={a.backdrop || art?.heroImageUrl || a.poster}
                autoStart={autoStart}
              />
            </div>
            {(score != null || !!a.services?.length) && (
              <div className="av-under">
                {!!a.services?.length && <TitleServices services={a.services} />}
                {score != null && (
                  <TitleRating score={score} ratings={community?.ratings} />
                )}
              </div>
            )}
            <TitleTeams />
            <TitleMedia
              key={'media-' + animeId}
              trailerId={a.trailerId}
              images={[bg, art?.heroImageUrl, ...(a.frames ?? []), a.poster]}
            />
            {!!a.recommended_data.length && (
              <TitleRecommendations items={a.recommended_data} />
            )}
            <Discussion key={animeId} animeId={String(animeId)} />
          </div>
        </div>
      </div>
    </article>
  );
}
