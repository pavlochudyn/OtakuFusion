import Image, { type ImageProps } from 'next/image';
import { canOptimizeImage } from '@/shared/utils/optimizable-image';

/** Catalog art, resized by Next.js when its host is configured. */
export function RemoteImage({
  src,
  alt,
  ...props
}: Omit<ImageProps, 'src'> & { src: string }) {
  return (
    <Image
      quality={70}
      {...props}
      src={src}
      alt={alt}
      unoptimized={!canOptimizeImage(src)}
    />
  );
}
