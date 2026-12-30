import type Artplayer from 'artplayer';
import { KEY_CODES, PLAYER_SKIP_SECONDS } from './playerConstants';
import {
  isFullscreen,
  toggleFullscreen,
} from './player-ready/attachFullscreen';
import { skipPlaybackBy } from './player-skip/skipPlaybackBy';

type KeyHandler = (event: KeyboardEvent, art: Artplayer) => void;

function withPreventDefault(handler: KeyHandler): KeyHandler {
  return (event, art) => {
    event.preventDefault();
    event.stopPropagation();
    handler(event, art);
  };
}

function togglePlayback(_event: KeyboardEvent, art: Artplayer): void {
  if (art.playing) art.pause();
  else void art.play();
}

const KEY_HANDLERS: Record<string, KeyHandler> = {
  [KEY_CODES.M]: (_, art) => {
    art.muted = !art.muted;
  },
  [KEY_CODES.F]: withPreventDefault((event, art) => {
    if (!event.repeat) toggleFullscreen(art);
  }),
  [KEY_CODES.V]: withPreventDefault((_, art) => {
    art.subtitle.show = !art.subtitle.show;
  }),
  [KEY_CODES.SPACE]: withPreventDefault(togglePlayback),
  [KEY_CODES.ENTER]: withPreventDefault(togglePlayback),
  [KEY_CODES.MEDIA_PLAY_PAUSE]: withPreventDefault(togglePlayback),
  [KEY_CODES.J]: withPreventDefault((_, art) => {
    skipPlaybackBy(art, -PLAYER_SKIP_SECONDS);
  }),
  [KEY_CODES.L]: withPreventDefault((_, art) => {
    skipPlaybackBy(art, PLAYER_SKIP_SECONDS);
  }),
  [KEY_CODES.ARROW_UP]: withPreventDefault((_, art) => {
    art.volume = Math.min(art.volume + 0.1, 1);
  }),
  [KEY_CODES.ARROW_DOWN]: withPreventDefault((_, art) => {
    art.volume = Math.max(art.volume - 0.1, 0);
  }),
  [KEY_CODES.ARROW_RIGHT]: withPreventDefault((_, art) => {
    skipPlaybackBy(art, PLAYER_SKIP_SECONDS);
  }),
  [KEY_CODES.ARROW_LEFT]: withPreventDefault((_, art) => {
    skipPlaybackBy(art, -PLAYER_SKIP_SECONDS);
  }),
  [KEY_CODES.ESCAPE]: withPreventDefault((_, art) => {
    if (isFullscreen(art)) toggleFullscreen(art);
  }),
};

/** Letter keys go by position, so they also work with a Ukrainian layout. */
function readKey(event: KeyboardEvent): string {
  const letter = /^Key([A-Z])$/.exec(event.code ?? '')?.[1];
  const latin = /^[a-z]$/i.test(event.key);
  return (letter && !latin ? letter : event.key).toLowerCase();
}

export function handlePlayerKeydown(
  event: KeyboardEvent,
  art: Artplayer
): void {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  const key = readKey(event);
  const target = event.target instanceof Element ? event.target : null;
  if (
    target?.closest(
      'select,[role="listbox"],[role="menu"],[role="dialog"],[contenteditable="true"]'
    )
  )
    return;
  // A clicked button keeps the focus. Letters mean nothing to it, so they still reach the player.
  const control = target?.closest('button,a,[role="button"]');
  if (control?.matches('div.art-control')) {
    if (key === KEY_CODES.ENTER) {
      event.preventDefault();
      (control as HTMLElement).click();
      return;
    }
  } else if (control && !/^[a-z]$/.test(key)) return;
  const tagName = (event.target as HTMLElement)?.tagName?.toLowerCase() ?? '';
  if (tagName === 'input' || tagName === 'textarea') return;

  const handler = KEY_HANDLERS[key];
  if (handler) handler(event, art);
}
