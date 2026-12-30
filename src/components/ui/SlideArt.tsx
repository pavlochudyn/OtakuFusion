'use client';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { BANNER_SIZES } from '@/shared/utils/optimizable-image';
import { useState } from 'react';
import './SlideArt.scss';

// Keep the last decoded frame under the replacement until its fade finishes.
export function SlideArt({
  src,
  priority = false,
  sizes = BANNER_SIZES,
}: {
  src: string;
  priority?: boolean;
  sizes?: string;
}) {
  const [frame, setFrame] = useState({ src, previous: '', ready: true });
  if (frame.src !== src) {
    setFrame({
      src,
      previous:
        frame.previous === src ? '' : frame.ready ? frame.src : frame.previous,
      ready: frame.previous === src,
    });
  }
  const settle = () =>
    setFrame((f) => (f.src === src && f.previous ? { ...f, previous: '' } : f));
  return (
    <>
      {frame.previous && (
        <RemoteImage
          key={frame.previous}
          fill
          alt=""
          sizes={sizes}
          loading="eager"
          src={frame.previous}
          className="way-art"
        />
      )}
      <RemoteImage
        key={src}
        fill
        alt=""
        sizes={sizes}
        src={src}
        priority={priority}
        className="way-art"
        data-ready={frame.ready}
        onLoad={() =>
          setFrame((f) =>
            f.src === src && !f.ready ? { ...f, ready: true } : f
          )
        }
        onError={() =>
          setFrame((f) =>
            f.src === src ? { ...f, previous: '', ready: false } : f
          )
        }
        onTransitionEnd={settle}
      />
    </>
  );
}
