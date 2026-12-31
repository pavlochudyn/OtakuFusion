'use client';
import { TitleLink } from '@/components/ui/TitleLink';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { RemoteImage } from '@/components/ui/RemoteImage';
import type { useScheduleQuery } from '@/hooks/queries';

type Events = NonNullable<ReturnType<typeof useScheduleQuery>['data']>;

/** Shown while another day loads. Keeps about the same height as the previous day. */
export function ScheduleBones({ count }: { count: number }) {
  const { t } = useTranslation('common');
  return (
    <div className="events" role="status" aria-label={t('actions.loading')}>
      {Array.from({ length: Math.min(Math.max(count, 4), 12) }, (_, i) => (
        <i key={i} className="way-bone schedule-bone" aria-hidden />
      ))}
    </div>
  );
}

export function ScheduleEmpty({ today }: { today: boolean }) {
  const { t } = useTranslation('common');
  return (
    <div className="schedule-empty" role="status">
      <CalendarDays size={20} aria-hidden />
      <div>
        <strong>{t(today ? 'schedule.emptyToday' : 'schedule.empty')}</strong>
        <small>{t('schedule.emptyHint')}</small>
      </div>
    </div>
  );
}

export function ScheduleEvents({
  events,
  stale,
}: {
  events: Events;
  stale: boolean;
}) {
  const { t } = useTranslation('common');
  return (
    <div className="events" aria-busy={stale} inert={stale}>
      {events.map((e, i) => (
        <TitleLink
          key={e.releaseDate + e.id + '-' + e.episode_no}
          href={'/watch/' + e.id}
        >
          {e.poster && (
            <RemoteImage
              src={e.poster}
              loading={i < 4 ? 'eager' : 'lazy'}
              alt=""
              width={45}
              height={61}
            />
          )}
          <div>
            <b>{e.title}</b>
            <small>
              <span>{t('watch.epShort', { number: e.episode_no })}</span>
              <time>{e.time.slice(0, 5)}</time>
            </small>
          </div>
          <ChevronRight size={14} />
        </TitleLink>
      ))}
    </div>
  );
}
