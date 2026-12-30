import { z } from 'zod';
import { statuses, type Status } from '@/features/watch/lib/list';
export const remoteStatuses = [
  'CURRENT',
  'COMPLETED',
  'PLANNING',
  'PAUSED',
  'DROPPED',
  'REPEATING',
] as const;
type Remote = (typeof remoteStatuses)[number];
export const toWay: Record<Remote, Status> = {
  CURRENT: 'WATCHING',
  COMPLETED: 'COMPLETED',
  PLANNING: 'PLANNED',
  PAUSED: 'ON_HOLD',
  DROPPED: 'DROPPED',
  REPEATING: 'WATCHING',
};
export const toAni: Record<Status, Remote> = {
  WATCHING: 'CURRENT',
  COMPLETED: 'COMPLETED',
  PLANNED: 'PLANNING',
  ON_HOLD: 'PAUSED',
  DROPPED: 'DROPPED',
};
export const change = z
  .object({
    animeId: z.number().int().positive().max(999999999),
    way: z.enum(statuses).nullable(),
    remote: z.enum(remoteStatuses).nullable(),
    direction: z.enum(['import', 'export']),
  })
  .strict();
export type Row = Omit<z.infer<typeof change>, 'direction'> & { title: string };
export function canApply(
  input: z.infer<typeof change>,
  way: Status | null,
  remote: Remote | null
) {
  if (
    input.way !== way ||
    input.remote !== remote ||
    (remote && toWay[remote] === way)
  )
    return false;
  return input.direction === 'import'
    ? !!remote
    : !!way && remote !== 'REPEATING';
}
