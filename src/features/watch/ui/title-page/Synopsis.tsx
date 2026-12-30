'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { motionEnabled } from '@/components/ui/motionPreference';
import { useTranslation } from '@/i18n/useTranslation';

export function Synopsis({ overview }: { overview: string }) {
  const { t } = useTranslation('common');
  const [expanded, expand] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const height = useRef<number | null>(null);

  function toggle() {
    height.current = box.current?.getBoundingClientRect().height ?? null;
    expand(!expanded);
  }
  useLayoutEffect(() => {
    const el = box.current,
      from = height.current;
    height.current = null;
    if (!el || from === null || !el.animate || !motionEnabled()) return;
    const to = el.getBoundingClientRect().height;
    const current = el.animate(
      [
        { height: from + 'px', overflow: 'clip' },
        { height: to + 'px', overflow: 'clip' },
      ],
      { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
    );

    return () => current.cancel();
  }, [expanded]);
  const more = overview.length > 650;
  const preview = overview
    .slice(0, 620)
    .replace(/\s+\S*$/, '')
    .trimEnd();
  return (
    <div ref={box} className="av-desc">
      {more && !expanded ? preview + '…' : overview}
      {more && (
        <button type="button" aria-expanded={expanded} onClick={toggle}>
          {t(expanded ? 'watch.fewerDetails' : 'watch.moreDetails')}
        </button>
      )}
    </div>
  );
}
