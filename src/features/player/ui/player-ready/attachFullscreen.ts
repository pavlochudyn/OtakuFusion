import type Artplayer from 'artplayer';

const WINDOW_CLASS = 'way-window-full';
/** Some embedded browsers accept the request and then never answer it. */
const ANSWER_MS = 600;

const toggles = new WeakMap<Artplayer, () => void>();

export function isFullscreen(art: Artplayer) {
  return (
    Boolean(art.fullscreen) ||
    art.template.$player.classList.contains(WINDOW_CLASS)
  );
}

export function toggleFullscreen(art: Artplayer) {
  toggles.get(art)?.();
}

/**
 * Real fullscreen when the browser allows it. Otherwise the player fills the window,
 * using the top layer so that no parent style can clip or cover it.
 */
export function attachFullscreen(art: Artplayer): () => void {
  const player = art.template.$player;
  const video = art.video as HTMLVideoElement & {
    webkitSupportsFullscreen?: boolean;
  };
  let waiting: ReturnType<typeof setTimeout> | undefined;

  function fillWindow(on: boolean) {
    clearTimeout(waiting);
    if (player.classList.contains(WINDOW_CLASS) === on) return;
    if (on && typeof player.showPopover === 'function') {
      player.popover = 'manual';
      player.showPopover();
    } else if (!on && player.popover) {
      player.hidePopover();
      player.popover = null;
    }
    player.classList.toggle(WINDOW_CLASS, on);
    player.classList.toggle('art-fullscreen', on);
    // Updates the button icon and the subtitle size.
    art.emit('fullscreen', on);
    art.emit('resize');
  }

  function toggle() {
    clearTimeout(waiting);
    if (player.classList.contains(WINDOW_CLASS)) return fillWindow(false);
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
    player.requestFullscreen().then(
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
      document.fullscreenElement === player &&
      player.classList.contains(WINDOW_CLASS)
    ) {
      player.classList.remove(WINDOW_CLASS);
      if (player.popover) player.popover = null;
    }
  }

  toggles.set(art, toggle);
  player.addEventListener('click', onClick, true);
  player.addEventListener('dblclick', onDoubleClick);
  document.addEventListener('fullscreenchange', onChange);
  return () => {
    clearTimeout(waiting);
    toggles.delete(art);
    player.removeEventListener('click', onClick, true);
    player.removeEventListener('dblclick', onDoubleClick);
    document.removeEventListener('fullscreenchange', onChange);
  };
}
