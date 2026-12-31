import 'server-only';
import { unstable_cache } from 'next/cache';
import { readWebCatalog, scheduleSchema } from '@/lib/api/web-catalog';
import { scheduleDay } from './schedule-week';

type Day = Awaited<ReturnType<typeof readWebCatalog>>;

// A partial day is fine for one response, but must not replace a full one in the cache.
class PartialDay extends Error {
  constructor(readonly day: Day) {
    super('Incomplete schedule day');
  }
}

const read = unstable_cache(
  async (date: string) => {
    const day = await readWebCatalog('schedule', new URLSearchParams({ date }));
    if ('degraded' in day && day.degraded) throw new PartialDay(day);
    return day;
  },
  [
    'public-schedule-v1',
    process.env.ANIVEY_API_URL ?? 'default',
    process.env.ANIVEY_CATALOG ?? 'on',
  ],
  { revalidate: 900 }
);

const DAY = 86400000;

/** One calendar day, shared by all visitors. Far dates skip the cache to keep it bounded. */
export async function publicSchedule(date: string): Promise<Day> {
  const distance = Math.abs(Date.parse(date + 'T00:00:00Z') - Date.now());
  try {
    if (!(distance < 60 * DAY))
      return await readWebCatalog('schedule', new URLSearchParams({ date }));
    return await read(date);
  } catch (error) {
    if (error instanceof PartialDay) return error.day;
    try {
      return scheduleSchema.parse(await scheduleDay(date));
    } catch {
      throw error;
    }
  }
}
