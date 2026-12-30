import { getImageProps } from 'next/image';

/** Hosts listed in next.config.ts images.remotePatterns that serve catalog art. */
const HOSTS = new Set([
  's4.anilist.co',
  'artworks.thetvdb.com',
  'cdn.myanimelist.net',
]);

export function canOptimizeImage(src: string): boolean {
  if (src.startsWith('/')) return !src.startsWith('//');
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

/**
 * Banners are about 1900 × 400 and get cropped by height, so the viewport width
 * would pick a blurry copy. One shared size also lets pages reuse the download.
 */
export const BANNER_SIZES = '1920px';

/** Resized URL for CSS backgrounds. `width` is the rendered width in CSS pixels. */
export function backgroundImageUrl(src: string, width: number): string {
  if (!canOptimizeImage(src)) return src;
  return getImageProps({ src, alt: '', width, height: width, quality: 70 })
    .props.src;
}
