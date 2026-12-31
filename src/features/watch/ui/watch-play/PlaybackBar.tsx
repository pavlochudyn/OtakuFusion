'use client';
import { StudioLogo } from '@/components/ui/StudioLogo';
import type { EmbeddedLang } from '../../lib/embedded-audio';
import { WaySelect } from '@/components/ui/WaySelect';
import { groupDubs, dubKey } from '../../lib/dub-groups';

import { WatchPlayShareButton } from './WatchPlayShareButton';
import { useMemo, useState, useEffect, useRef } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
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

/** What the chosen audio track is doing right now. */
export type PlaybackPhase = 'processing' | 'buffering' | 'ready' | 'failed';
const phases = {
  processing: { state: 'pending', note: 'player.processing' },
  buffering: { state: 'pending', note: 'player.bufferingState' },
  ready: { state: 'playing', note: 'player.ready' },
  failed: { state: 'failed', note: 'player.unavailable' },
} as const;

export function PlaybackBar({
  onEpisode,
  beforeSwitch,
  embedded,
  embeddedAvailable,
  results,
  phase,
  russian,
  leaveRussian,
}: {
  /** The Russian track of the current stream is playing over the base selection. */
  russian: boolean;
  leaveRussian: () => void;
  phase: PlaybackPhase;
  beforeSwitch: () => void;
  embeddedAvailable: { ja: boolean; en: boolean; ru: boolean };
  embedded: (lang: EmbeddedLang, apply: boolean) => boolean;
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
  // What the stream was chosen for. Russian is a track inside that stream.
  const base =
    watch.playbackAudio === 'uk' && chosen
      ? 'uk:' + dubKey(chosen.team)
      : watch.playbackAudio;
  const selected = russian ? 'ru' : base;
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
        : value === 'ru' ||
            (russian && value === base) ||
            ((value === 'ja' || value === 'en') && embeddedAvailable[value])
          ? 'ready'
          : watch.audioState(
              value === 'ja' || value === 'en' ? value : 'uk',
              value.startsWith('uk:') ? value.slice(3) : undefined
            );
    const history = tokens.map(
      (token) =>
        results[JSON.stringify([animeId, watch.episodeId, lang, token])]
    );
    const broken = active
      ? results[
          JSON.stringify([
            animeId,
            watch.episodeId,
            lang,
            lang === 'uk' ? watch.selectedDubToken : null,
          ])
        ] === 'failed'
      : history.every((v) => v === 'failed');
    const available = active
      ? !!watch.streamUrl &&
        !watch.streamOverlayMessage &&
        !showErrorBlock &&
        !broken
      : eligible &&
        !broken &&
        (prepared === 'ready' ||
          (prepared !== 'failed' && history.includes('playing')));
    const status = phases[active ? (broken ? 'failed' : phase) : 'ready'];
    return {
      value,
      label,
      icon: <span className="way-lang">{lang.toUpperCase()}</span>,
      eligible,
      available,
      active,
      prepared,
      state: status.state,
      note: t(status.note),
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
    ...(embeddedAvailable.ru
      ? [audioOption('ru', t('watch.audioRussian'), true)]
      : []),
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
  const confirmed = tracks.filter((t) => t.available);
  // The chosen track stays in the menu while it loads, so its state is always visible.
  const listed = [
    // The team is unknown until the episode data arrives.
    ...(tracks.some((track) => track.active)
      ? []
      : [
          {
            value: selected,
            label: t('watch.audioUkrainian'),
            icon: <span className="way-lang">UK</span>,
            state: phases[phase].state,
            note: t(phases[phase].note),
          },
        ]),
    ...tracks.filter((track) => track.available || track.active),
  ];
  const candidates = tracks
    .filter((t) => !t.active && t.eligible && !t.available && !t.prepared)
    .map((t) => t.value);
  const batch = JSON.stringify(candidates);
  const selection = useRef(0);
  const scope = JSON.stringify([animeId, watch.episodeId, selected]);
  useEffect(
    () => () => {
      selection.current++;
    },
    [scope]
  );
  const prepareMenu = watch.prepareMenu;
  useEffect(() => {
    if (!watch.buffering && batch !== '[]')
      prepareMenu(JSON.parse(batch), !confirmed.length);
  }, [watch.buffering, batch, prepareMenu, confirmed.length]);
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !watch.buffering && batch !== '[]')
        prepareMenu(JSON.parse(batch));
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [batch, prepareMenu, watch.buffering]);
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
            options={listed}
            onOpen={() => watch.prepareMenu(candidates, true)}
            onChange={async (key) => {
              const request = ++selection.current;
              if (key === selected) return;
              if (
                (key === 'ja' || key === 'en' || key === 'ru') &&
                embedded(key, true)
              )
                return;
              if (key === 'ru') return;
              if (key === base) {
                leaveRussian();
                return;
              }
              const ok = await watch.prepareAudio(
                key === 'ja' || key === 'en' ? key : 'uk',
                key.startsWith('uk:') ? key.slice(3) : undefined
              );
              if (!ok || request !== selection.current) return;
              leaveRussian();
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
              aria-label={t('watch.theater')}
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
              shareTitle={watch.animeInfo?.title ?? 'Aniway'}
            />
          </div>
          {toggle}
        </div>
      </div>
    </section>
  );
}
