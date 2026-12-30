import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';

export const SCHEDULE_TIME_ZONE = 'Europe/Kyiv';

export function getKyivScheduleDateString(date = new Date()): string {
  return format(toZonedTime(date, SCHEDULE_TIME_ZONE), 'yyyy-MM-dd');
}
