'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';

const DAYS = 15;

export function DayRail({
  offset,
  date,
  animate,
  onChoose,
  onWarm,
}: {
  offset: number;
  date: (offset: number) => Date;
  animate: boolean;
  onChoose: (offset: number) => void;
  onWarm: (day: string) => void;
}) {
  const { t, i18n } = useTranslation('common');
  const first = Math.floor(offset / DAYS) * DAYS;
  const rail = useRef<HTMLDivElement>(null);
  // Load ahead only when the pointer rests on a day, not when it passes over the row.
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(resting.current), []);
  function warmSoon(day: string) {
    clearTimeout(resting.current);
    resting.current = setTimeout(() => onWarm(day), 120);
  }
  useLayoutEffect(() => {
    const row = rail.current;
    const active = row?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({
      left: active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2,
      behavior: animate ? 'smooth' : 'instant',
    });
  }, [offset, animate]);
  return (
    <div className="days">
      <button
        aria-label={t('actions.previous')}
        onClick={() => onChoose(offset - DAYS)}
      >
        <ChevronLeft />
      </button>
      <div className="rail" ref={rail}>
        {Array.from({ length: DAYS }, (_, i) => {
          const n = first + i,
            d = date(n);
          return (
            <button
              key={n}
              aria-current={n === 0 ? 'date' : undefined}
              aria-label={d.toLocaleDateString(i18n.language, {
                dateStyle: 'full',
                timeZone: 'UTC',
              })}
              aria-pressed={offset === n}
              onClick={() => onChoose(n)}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch')
                  warmSoon(d.toISOString().slice(0, 10));
              }}
              onPointerLeave={() => clearTimeout(resting.current)}
              onFocus={() => warmSoon(d.toISOString().slice(0, 10))}
            >
              <small>
                {d.toLocaleDateString(i18n.language, {
                  weekday: 'short',
                  timeZone: 'UTC',
                })}
              </small>
              {d.getUTCDate()}
            </button>
          );
        })}
      </div>
      <button
        aria-label={t('actions.next')}
        onClick={() => onChoose(offset + DAYS)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
