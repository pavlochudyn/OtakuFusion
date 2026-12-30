import type Artplayer from 'artplayer';

const WINDOW_CLASS = 'way-window-full';
/** Some embedded browsers accept the request and then never answer it. */
const ANSWER_MS = 600;

const toggles = new WeakMap<Artplayer, () => void>();

/**
 * The stage stays on the page while the player is replaced for the next episode,
 * so fullscreen belongs to it and not to the player.
 */
function hostOf(art: Artplayer): HTMLElement {
  const player = art.template.$player;
  return player.closest<HTMLElement>('.watch-play-shell__stage') ?? player;
}

export function isFullscreen(art: Artplayer) {
  const host = hostOf(art);
  return (
    Boolean(art.fullscreen) ||
    document.fullscreenElement === host ||
    host.classList.contains(WINDOW_CLASS)
  );
}

export function toggleFullscreen(art: Artplayer) {
  toggles.get(art)?.();
}

const withPlayer = new WeakSet<HTMLElement>();

// Escape also has to work while the next episode loads and there is no player.
let stopEscape = () => {};
function closeWithEscape(host: HTMLElement) {
  stopEscape();
  function onKeydown(event: KeyboardEvent) {
    if (!host.isConnected) return stopEscape();
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    // A ready player closes it itself and updates its own button.
    if (withPlayer.has(host)) return;
    event.preventDefault();
    leaveWindow(host);
  }
  document.addEventListener('keydown', onKeydown);
  stopEscape = () => document.removeEventListener('keydown', onKeydown);
}

function enterWindow(host: HTMLElement) {
  if (typeof host.showPopover === 'function') {
    host.popover = 'manual';
    host.showPopover();
  }
  host.classList.add(WINDOW_CLASS);
  closeWithEscape(host);
}

function leaveWindow(host: HTMLElement) {
  stopEscape();
  if (host.popover) {
    host.hidePopover();
    host.popover = null;
  }
  host.classList.remove(WINDOW_CLASS);
}

/**
 * Real fullscreen when the browser allows it. Otherwise the player fills the window,
 * using the top layer so that no parent style can clip or cover it.
 */
export function attachFullscreen(art: Artplayer): () => void {
  const player = art.template.$player;
  const host = hostOf(art);
  const video = art.video as HTMLVideoElement & {
    webkitSupportsFullscreen?: boolean;
  };
  let waiting: ReturnType<typeof setTimeout> | undefined;

  function show(on: boolean) {
    player.classList.toggle('art-fullscreen', on);
    // Updates the button icon and the subtitle size.
    art.emit('fullscreen', on);
    art.emit('resize');
  }

  function fillWindow(on: boolean) {
    clearTimeout(waiting);
    if (host.classList.contains(WINDOW_CLASS) === on) return;
    if (on) enterWindow(host);
    else leaveWindow(host);
    show(on);
  }

  function toggle() {
    clearTimeout(waiting);
    if (host.classList.contains(WINDOW_CLASS)) return fillWindow(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    if (art.fullscreen) {
      art.fullscreen = false;
      return;
    }
    // iPhones open their own video player.
    if (!document.fullscreenEnabled && video.webkitSupportsFullscreen) {
      art.fullscreen = true;
      return;
    }
    if (!document.fullscreenEnabled) return fillWindow(true);
    waiting = setTimeout(() => fillWindow(true), ANSWER_MS);
    host.requestFullscreen().then(
      () => clearTimeout(waiting),
      () => fillWindow(true)
    );
  }

  // Runs before Artplayer's own button handler, which has no fallback.
  function onClick(event: MouseEvent) {
    if (!(event.target as Element).closest('.art-control-fullscreen')) return;
    event.preventDefault();
    event.stopPropagation();
    toggle();
  }
  function onDoubleClick(event: MouseEvent) {
    if ((event.target as Element).closest('.art-layer-videoToggle')) toggle();
  }
  function onChange() {
    clearTimeout(waiting);
    // A late answer replaces the window mode.
    if (
      document.fullscreenElement === host &&
      host.classList.contains(WINDOW_CLASS)
    )
      leaveWindow(host);
  }

  toggles.set(art, toggle);
  withPlayer.add(host);
  player.addEventListener('click', onClick, true);
  player.addEventListener('dblclick', onDoubleClick);
  document.addEventListener('fullscreenchange', onChange);
  // The previous episode was fullscreen, so this one already is.
  if (isFullscreen(art)) show(true);
  return () => {
    clearTimeout(waiting);
    toggles.delete(art);
    withPlayer.delete(host);
    player.removeEventListener('click', onClick, true);
    player.removeEventListener('dblclick', onDoubleClick);
    document.removeEventListener('fullscreenchange', onChange);
  };
}
