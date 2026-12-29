'use client';
import { isMissingAudio } from '../../hooks/watchResolveRetry';
import { StudioLogo } from '@/components/ui/StudioLogo';
import { WaySelect } from '@/components/ui/WaySelect';
import { groupDubs, dubKey } from '../../lib/dub-groups';

import { WatchPlayShareButton } from './WatchPlayShareButton';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Monitor,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Mic2,
} from 'lucide-react';
import { useWatchPlay } from './WatchPlayProvider';
import { findWatchEpisode } from '@/features/watch/lib/watch-play-episode-utils';
import './PlaybackBar.scss';

export function PlaybackBar({
  onEpisode,
  beforeSwitch,
  loading,
  embedded,
  embeddedAvailable,
  results,
}: {
  beforeSwitch: () => void;
  loading: boolean;
  embeddedAvailable: { ja: boolean; en: boolean };
  embedded: (lang: 'ja' | 'en', apply: boolean) => boolean;
  results: Record<string, 'playing' | 'failed'>;
  onEpisode: (id: string) => void;
}) {
  const { watch, animeId, showErrorBlock } = useWatchPlay();
  const { t } = useTranslation('common');
  const [wide, setWide] = useState(false);
  const [hidden, setHidden] = useState(false);
  const list = watch.episodes ?? [];
  const current = findWatchEpisode(list, watch.episodeId);
  const index = current ? list.indexOf(current) : -1;
  const options = current?.dubOptions ?? [];
  const groups = groupDubs(options);
  const chosen = options.find((o) => o.token === watch.selectedDubToken);
  const selected =
    watch.playbackAudio === 'uk' && chosen
      ? 'uk:' + dubKey(chosen.team)
      : watch.playbackAudio;
  const audioOption = (
    value: string,
    label: string,
    eligible: boolean,
    tokens: (string | null)[] = [null]
  ) => {
    const active = value === selected;
    const lang = value.startsWith('uk:') ? 'uk' : value;
    const prepared =
      !eligible || active
        ? undefined
        : (value === 'ja' || value === 'en') && embeddedAvailable[value]
          ? 'ready'
          : watch.audioState(
              value === 'ja' || value === 'en' ? value : 'uk',
              value.startsWith('uk:') ? value.slice(3) : undefined
            );
    const history = tokens.map(
      (token) =>
        results[JSON.stringify([animeId, watch.episodeId, lang, token])]
    );
    const currentResult =
      results[
        JSON.stringify([
          animeId,
          watch.episodeId,
          lang,
          lang === 'uk' ? watch.selectedDubToken : null,
        ])
      ];
    function health() {
      if (active && watch.buffering) return 'pending';
      if (
        active &&
        !watch.streamUrl &&
        isMissingAudio(watch.streamErrorCode ?? '')
      )
        return 'missing';
      if (
        active &&
        (watch.streamOverlayMessage || showErrorBlock) &&
        !watch.streamUrl
      )
        return 'failed';
      if (active && currentResult === 'failed') return 'failed';
      if (active && loading) return 'pending';
      if (active && currentResult === 'playing') return 'playing';
      if (active && watch.streamUrl) return 'ready';
      if (!eligible) return 'missing';
      if (prepared) return prepared;
      if (history.includes('playing')) return 'playing';
      if (history.length && history.every((v) => v === 'failed'))
        return 'failed';
      return 'listed';
    }
    const status = health();
    const state: 'playing' | 'failed' | 'pending' | 'listed' =
      status === 'ready' ? 'playing' : status === 'missing' ? 'failed' : status;
    return {
      value,
      label,
      icon: <span className="way-lang">{lang.toUpperCase()}</span>,
      disabled: !eligible,
      state,
      note: t(`player.${status}`),
    };
  };
  const counts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ep of watch.episodes ?? []) {
      for (const group of groupDubs(ep.dubOptions ?? [])) {
        counts.set(group.key, (counts.get(group.key) ?? 0) + 1);
      }
    }
    return counts;
  }, [watch.episodes]);
  const tracks = [
    audioOption(
      'ja',
      'Japanese Dub',
      !!watch.anikotoJapaneseEligible || embeddedAvailable.ja
    ),
    audioOption(
      'en',
      'English Dub',
      !!watch.anikotoEnglishEligible || embeddedAvailable.en
    ),
    ...(groups.length
      ? groups.map((g) => ({
          ...audioOption(
            'uk:' + g.key,
            g.name,
            true,
            g.sources.map((s) => s.token)
          ),
          icon: <StudioLogo name={g.name} />,
          detail:
            t('watch.audioUkrainian') +
            ' · ' +
            t('watch.episode', { count: counts.get(g.key) ?? 1 }),
        }))
      : [
          audioOption(
            'uk',
            t('watch.audioUkrainian'),
            !!watch.hikkaLanguageMenuEligible,
            [watch.selectedDubToken]
          ),
        ]),
  ];
  const toggle = (
    <button
      type="button"
      className="av-bar-toggle"
      data-way-tip="end"
      aria-expanded={!hidden}
      aria-label={t(hidden ? 'watch.showBar' : 'watch.hideBar')}
      onClick={() => setHidden(!hidden)}
    >
      {hidden ? <ChevronDown /> : <ChevronUp />}
    </button>
  );
  if (hidden)
    return (
      <div className="av-bar-collapsed" data-wide={wide}>
        {toggle}
      </div>
    );
  return (
    <section
      className="av-bar"
      data-wide={wide}
      aria-label={t('watch.playbackNav')}
    >
      <div className="av-bar-inner">
        <div className="av-bar-row">
          <button
            type="button"
            disabled={index <= 0}
            data-way-tip="center"
            aria-label={t('watch.prevEp')}
            onClick={() => onEpisode(list[index - 1].id)}
          >
            <ChevronLeft />
          </button>
          <WaySelect
            icon={<Clapperboard />}
            label={t('watch.episodes')}
            value={current?.id ?? ''}
            onChange={onEpisode}
            options={list.map((ep) => ({
              value: ep.id,
              label: t('watch.episodeNumber', { number: ep.episode_no }),
            }))}
          />
          <button
            type="button"
            disabled={index < 0 || index >= list.length - 1}
            data-way-tip="center"
            aria-label={t('player.nextEpisode')}
            onPointerEnter={watch.prepareNextEpisode}
            onFocus={watch.prepareNextEpisode}
            onClick={() => onEpisode(list[index + 1].id)}
          >
            <ChevronRight />
          </button>
          <WaySelect
            icon={<Mic2 />}
            className="av-team"
            label={t('player.audio')}
            value={selected}
            options={tracks}
            previewScope={JSON.stringify([animeId, watch.episodeId])}
            onClose={watch.stopMenu}
            onOpen={() =>
              watch.prepareMenu(
                tracks
                  .filter(
                    ({ value, disabled }) =>
                      !disabled &&
                      value !== selected &&
                      !(
                        (value === 'ja' || value === 'en') &&
                        embedded(value, false)
                      )
                  )
                  .map((item) => item.value)
              )
            }
            onPreview={(key) => {
              if ((key === 'ja' || key === 'en') && embedded(key, false))
                return;
              if (key === 'ja' || key === 'en' || key === 'uk')
                watch.prepareAudio(key);
              else if (key.startsWith('uk:'))
                watch.prepareAudio('uk', key.slice(3));
            }}
            onChange={(key) => {
              if (key === selected) return;
              if ((key === 'ja' || key === 'en') && embedded(key, true)) return;
              beforeSwitch();
              if (key === 'ja' || key === 'en' || key === 'uk')
                watch.setPlaybackAudio(key);
              else {
                const g = groups.find((g) => 'uk:' + g.key === key);
                if (g) watch.selectDub(g.sources[0].token);
              }
            }}
          />
          <div className="av-bar-tools">
            <button
              type="button"
              className="way-theater"
              data-way-tip="center"
              aria-label="Theater mode"
              aria-pressed={wide}
              onClick={(event) => {
                const player = event.currentTarget.closest('#player');
                setWide(!wide);
                requestAnimationFrame(() =>
                  player?.scrollIntoView({ block: 'start' })
                );
              }}
            >
              <Monitor size={16} />
            </button>
            <WatchPlayShareButton
              animeId={animeId}
              episodeId={watch.episodeId}
              shareTitle={watch.animeInfo?.title ?? 'Way'}
            />
          </div>
          {toggle}
        </div>
      </div>
    </section>
  );
}
