// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import type Artplayer from 'artplayer';
import {
  attachFullscreen,
  isFullscreen,
  toggleFullscreen,
} from './attachFullscreen';

let stage: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = '<div class="watch-play-shell__stage"></div>';
  stage = document.querySelector('.watch-play-shell__stage')!;
  Object.defineProperty(document, 'fullscreenEnabled', {
    configurable: true,
    value: false,
  });
});

function mount() {
  stage.innerHTML = '<div class="art-video-player"><video></video></div>';
  const player = stage.querySelector<HTMLDivElement>('.art-video-player')!;
  const art = {
    template: { $player: player },
    video: player.querySelector('video'),
    fullscreen: false,
    emit: vi.fn(),
  } as unknown as Artplayer;
  return { art, player, detach: attachFullscreen(art) };
}
const escape = () =>
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

it('stays open when the player is replaced for the next episode', () => {
  const first = mount();
  toggleFullscreen(first.art);
  first.detach();
  const next = mount();
  expect(isFullscreen(next.art)).toBe(true);
  expect(next.player.classList.contains('art-fullscreen')).toBe(true);
  expect(next.art.emit).toHaveBeenCalledWith('fullscreen', true);
  toggleFullscreen(next.art);
  expect(isFullscreen(next.art)).toBe(false);
  expect(next.player.classList.contains('art-fullscreen')).toBe(false);
});

it('closes with Escape while the next episode is loading', () => {
  const first = mount();
  toggleFullscreen(first.art);
  escape();
  // With a player on screen its own key handler does this.
  expect(isFullscreen(first.art)).toBe(true);
  first.detach();
  stage.innerHTML = '';
  escape();
  expect(stage.className).toBe('watch-play-shell__stage');
});
