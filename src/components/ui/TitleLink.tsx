'use client';
import { useState, type ComponentProps } from 'react';
import Link from 'next/link';

/**
 * Link to a title. The page is prefetched when the reader points at the link, not when
 * the link scrolls into view: each title page costs one AniList request, and a list
 * of thirty links would use up the whole minute.
 */
export function TitleLink(props: Omit<ComponentProps<typeof Link>, 'prefetch'>) {
  const [intent, preload] = useState(false);
  return (
    <Link
      {...props}
      prefetch={intent}
      onMouseEnter={() => preload(true)}
      onFocus={() => preload(true)}
      onTouchStart={() => preload(true)}
    />
  );
}
