import { backgroundImageUrl } from '@/shared/utils/optimizable-image';

/** Inline background for decorative art. Ignores anything that is not HTTPS. */
export const picture = (url: string | null | undefined, width: number) =>
  url?.startsWith('https://')
    ? {
        backgroundImage:
          'url(' + JSON.stringify(backgroundImageUrl(url, width)) + ')',
      }
    : {};
