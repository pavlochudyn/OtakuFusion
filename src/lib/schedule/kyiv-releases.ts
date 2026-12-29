import { formatInTimeZone } from 'date-fns-tz';
import { SCHEDULE_TIME_ZONE } from './schedule-timezone';
export function kyivReleases<T extends { releaseDate: string; time: string }>(
  day: string,
  items: T[]
) {
  return items
    .flatMap((item) => {
      const utc = new Date(item.releaseDate + 'T' + item.time + 'Z');
      if (!Number.isFinite(utc.getTime())) return [];
      const [releaseDate, time] = formatInTimeZone(
        utc,
        SCHEDULE_TIME_ZONE,
        'yyyy-MM-dd HH:mm:ss'
      ).split(' ');
      return releaseDate === day ? [{ ...item, releaseDate, time }] : [];
    })
    .sort((a, b) => a.time.localeCompare(b.time));
}
