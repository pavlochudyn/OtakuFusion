'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from '@/i18n/useTranslation';
import { ErrorState } from '@/components/ui/states/ErrorState';
import { useMotionEnabled } from '@/components/ui/motionPreference';
import { useScheduleQuery } from '@/hooks/queries';
import { useDelayedFlag } from '@/hooks/useDelayedFlag';
import { DayRail } from './DayRail';
import { ScheduleBones, ScheduleEmpty, ScheduleEvents } from './ScheduleEvents';
import { useKyivToday } from './useKyivToday';
import { useSmoothHeight } from './useSmoothHeight';
import '../Special.scss';

export function Schedule({ today }: { today: string }) {
  const { t, i18n } = useTranslation('common');
  const base = useKyivToday(today);
  const [offset, choose] = useState(0);
  const date = (n: number) =>
    new Date(Date.parse(base + 'T12:00:00Z') + n * 86400000);
  const day = date(offset).toISOString().slice(0, 10);
  const {
    data,
    displayed,
    warm,
    refetch,
    isError,
    isPending,
    isPlaceholderData,
  } = useScheduleQuery(day);
  const loading = useDelayedFlag(isPending || isPlaceholderData, 160);
  const animate = useMotionEnabled();
  const results = useSmoothHeight(animate);
  return (
    <section className="av-dates">
      <h1>{t('nav.schedule')}</h1>
      <p>
        {date(offset).toLocaleDateString(i18n.language, {
          dateStyle: 'long',
          timeZone: 'UTC',
        })}{' '}
        · Europe/Kyiv
      </p>
      <DayRail
        offset={offset}
        date={date}
        animate={animate}
        onChoose={choose}
        onWarm={(day) => void warm(day)}
      />
      <div
        ref={results}
        className="schedule-results"
        aria-busy={isPlaceholderData || isPending}
      >
        <div className="schedule-stack">
          <AnimatePresence mode="wait">
            {(loading || !isPending) && (
              <motion.div
                key={loading ? 'loading' : isError ? 'error' : displayed}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, pointerEvents: 'none' }}
                transition={{ duration: animate ? 0.18 : 0, ease: 'easeInOut' }}
              >
                {loading ? (
                  <ScheduleBones count={data?.length ?? 0} />
                ) : isError ? (
                  <ErrorState
                    message={t('schedule.loadError')}
                    onRetry={() => void refetch()}
                  />
                ) : !data?.length ? (
                  <ScheduleEmpty today={displayed === base} />
                ) : (
                  <ScheduleEvents events={data} stale={isPlaceholderData} />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
