'use client';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { StudioLogo } from '@/components/ui/StudioLogo';
import { groupDubs, dubKey } from '../../lib/dub-groups';
import { findWatchEpisode } from '../../lib/watch-play-episode-utils';
import { useWatchPlay } from '../watch-play/WatchPlayProvider';

/** Dub teams of the chosen episode, or of the whole title while it loads. */
export function TitleTeams() {
  const { t } = useTranslation('common');
  const { watch } = useWatchPlay();
  const options =
    findWatchEpisode(watch.episodes, watch.episodeId)?.dubOptions ?? [];
  const teams = options.length
    ? groupDubs(options).map((g) => g.name)
    : [
        ...new Map(
          (watch.animeInfo?.teams ?? []).map((name) => [dubKey(name), name])
        ).values(),
      ];
  if (!teams.length) return null;
  return (
    <section className="av-card av-strip">
      <h2 className="av-label">
        <Link href="/teams">
          {options.length ? t('watch.dubTeam') : t('unified.credits')} ↗
        </Link>
      </h2>
      <div className="av-voices">
        {teams.map((name) => {
          const matches = options.filter(
            (o) => dubKey(o.team) === dubKey(name)
          );
          const chosen =
            watch.playbackAudio === 'uk' &&
            matches.some((o) => o.token === watch.selectedDubToken);
          return (
            <span className="av-team-chip" key={name}>
              <button
                disabled={!matches.length}
                aria-pressed={chosen}
                onClick={() => watch.selectDub(matches[0].token)}
              >
                <StudioLogo name={name} size={21} />
                {chosen && <Check size={13} />}
                {name}
              </button>
              <Link
                aria-label={t('nav.teams') + ' · ' + name}
                href={'/teams?team=' + encodeURIComponent(name)}
              >
                <ArrowUpRight size={14} />
              </Link>
            </span>
          );
        })}
      </div>
    </section>
  );
}
