export const statuses = [
  'WATCHING',
  'COMPLETED',
  'PLANNED',
  'ON_HOLD',
  'DROPPED',
] as const;
export type Status = (typeof statuses)[number];
export const labels = {
  WATCHING: 'Watching',
  COMPLETED: 'Completed',
  PLANNED: 'Plan to watch',
  ON_HOLD: 'On hold',
  DROPPED: 'Dropped',
};
export const colors = {
  WATCHING: '#10b981',
  COMPLETED: '#3b82f6',
  PLANNED: '#8b5cf6',
  ON_HOLD: '#f59e0b',
  DROPPED: '#ef4444',
};
export type Snapshot = {
  score?: number;
  progress?: number;
  mine: Status | null;
  counts: Record<Status, number>;
};
