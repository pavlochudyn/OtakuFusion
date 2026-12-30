import { expect, it } from 'vitest';
import { backgroundImageUrl, canOptimizeImage } from './optimizable-image';

const cover =
  'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx1.png';

it('optimizes only configured catalog hosts', () => {
  expect(canOptimizeImage(cover)).toBe(true);
  expect(canOptimizeImage('/brand/aniway.svg')).toBe(true);
  expect(canOptimizeImage('//evil.example/a.png')).toBe(false);
  expect(canOptimizeImage('https://s4.anilist.co.evil.example/a.png')).toBe(
    false
  );
  expect(canOptimizeImage('')).toBe(false);
});

it('resizes backgrounds and leaves other hosts unchanged', () => {
  expect(backgroundImageUrl(cover, 48)).toContain('/_next/image?url=');
  const other = 'https://i.ytimg.com/vi/x/hqdefault.jpg';
  expect(backgroundImageUrl(other, 48)).toBe(other);
});
