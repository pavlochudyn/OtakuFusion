'use client';
import Image from 'next/image';
import { useState } from 'react';
import './SlideArt.scss';

// Keep the last decoded frame under the replacement until its fade finishes.
export function SlideArt({
  src,
  priority = false,
}: {
  src: string;
  priority?: boolean;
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
        <Image
          key={frame.previous}
          fill
          alt=""
          unoptimized
          loading="eager"
          src={frame.previous}
          className="way-art"
        />
      )}
      <Image
        key={src}
        fill
        alt=""
        unoptimized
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
