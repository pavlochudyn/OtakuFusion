// @vitest-environment jsdom
import { it, expect, vi } from 'vitest';
import type Artplayer from 'artplayer';
import { attachCaptionStyle, applyCaptionStyle } from './captionStyle';
import { readHlsQualityPreference } from './hlsQualityStorage';
it('starts adaptive and respects explicit quality', () => {
  localStorage.clear();
  expect(readHlsQualityPreference()).toBe('auto');
  localStorage.setItem('otakufusion:player:hls-quality', '720');
  expect(readHlsQualityPreference()).toEqual({ height: 720 });
  localStorage.clear();
});
it('keeps captions on resize and removes handlers', () => {
  const root = document.createElement('div');
  root.innerHTML =
    '<button data-caption="size" value="2"></button><button data-caption="color" value="1"></button>';
  const style = vi.fn();
  const art = {
    width: 1000,
    template: { $player: root },
    subtitle: { style },
  } as unknown as Artplayer;
  const clear = attachCaptionStyle(art, root);
  const [large, gold] = root.querySelectorAll('button');
  large.click();
  gold.click();
  applyCaptionStyle(art);
  expect(style).toHaveBeenLastCalledWith({
    fontSize: '26px',
    color: '#ffe28c',
  });
  clear();
  style.mockClear();
  large.click();
  expect(style).not.toHaveBeenCalled();
  localStorage.clear();
});
