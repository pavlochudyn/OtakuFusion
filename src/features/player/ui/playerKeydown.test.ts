// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';
import type Artplayer from 'artplayer';
import {
  attachFullscreen,
  isFullscreen,
} from './player-ready/attachFullscreen';
import { handlePlayerKeydown } from './playerKeydown';

let art: Artplayer;
const setEnabled = (value: boolean) =>
  Object.defineProperty(document, 'fullscreenEnabled', {
    configurable: true,
    value,
  });

beforeEach(() => {
  document.body.innerHTML =
    '<div id="p"><video></video><div class="art-control" role="button" tabindex="0"></div></div><button id="out"></button>';
  const player = document.querySelector<HTMLDivElement>('#p')!;
  art = {
    template: { $player: player },
    video: player.querySelector('video'),
    fullscreen: false,
    playing: true,
    pause: vi.fn(),
    emit: vi.fn(),
  } as unknown as Artplayer;
  setEnabled(false);
  attachFullscreen(art);
});

function press(selector: string, init: KeyboardEventInit) {
  const target = document.querySelector(selector)!;
  const event = new KeyboardEvent('keydown', { bubbles: true, ...init });
  target.addEventListener(
    'keydown',
    (e) => handlePlayerKeydown(e as KeyboardEvent, art),
    { once: true }
  );
  target.dispatchEvent(event);
}

it('opens with F on a focused control and in a Ukrainian layout, closes with Escape', () => {
  press('.art-control', { key: 'а', code: 'KeyF' });
  expect(isFullscreen(art)).toBe(true);
  press('.art-control', { key: 'Escape', code: 'Escape' });
  expect(isFullscreen(art)).toBe(false);
  press('#out', { key: 'f', code: 'KeyF' });
  expect(isFullscreen(art)).toBe(true);
});

it('leaves Space to other buttons on the page', () => {
  press('#out', { key: ' ', code: 'Space' });
  expect(art.pause).not.toHaveBeenCalled();
  press('.art-control', { key: ' ', code: 'Space' });
  expect(art.pause).toHaveBeenCalledOnce();
});

it('fills the window when the browser never answers', () => {
  vi.useFakeTimers();
  setEnabled(true);
  const player = art.template.$player;
  player.requestFullscreen = () => new Promise(() => {});
  press('#p', { key: 'f', code: 'KeyF' });
  expect(isFullscreen(art)).toBe(false);
  vi.advanceTimersByTime(700);
  expect(isFullscreen(art)).toBe(true);
  vi.useRealTimers();
});
