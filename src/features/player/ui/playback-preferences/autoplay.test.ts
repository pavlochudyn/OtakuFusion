// @vitest-environment jsdom
import { expect, it } from 'vitest';
import type Artplayer from 'artplayer';
import { bindAutoplay, autoplayEnabled } from './autoplay';
it('persists autoplay across episodes and detaches the switch', () => {
  const button = document.createElement('button');
  const art = {} as Artplayer;
  const clear = bindAutoplay(art, button);
  expect(button.getAttribute('aria-checked')).toBe('true');
  button.click();
  expect(button.getAttribute('aria-checked')).toBe('false');
  clear();
  button.click();
  expect(autoplayEnabled({} as Artplayer)).toBe(false);
  localStorage.removeItem('way:player:autoplay');
});
