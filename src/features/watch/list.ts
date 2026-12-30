export const statuses = [
  'WATCHING',
  'COMPLETED',
  'PLANNED',
  'ON_HOLD',
  'DROPPED',
] as const;
export type Status = (typeof statuses)[number];
export const colors = {
  WATCHING: '#10b981',
  COMPLETED: '#60a5fa',
  PLANNED: '#a78bfa',
  ON_HOLD: '#f59e0b',
  DROPPED: '#f87171',
};
export type Snapshot = {
  score?: number;
  progress?: number;
  mine: Status | null;
  counts: Record<Status, number>;
};
