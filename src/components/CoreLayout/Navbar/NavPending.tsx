'use client';
import { useLinkStatus } from 'next/link';

/** Marks a link while its page is loading. */
export function NavPending() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden className="way-pending" /> : null;
}
