import type { Snapshot } from './list';
export function distribution(
  items: { status: string; amount: number }[]
): Snapshot['counts'] {
  const counts = {
    WATCHING: 0,
    COMPLETED: 0,
    PLANNED: 0,
    ON_HOLD: 0,
    DROPPED: 0,
  };
  for (const { status, amount } of items) {
    switch (status) {
      case 'CURRENT':
      case 'REPEATING':
        counts.WATCHING += amount;
        break;
      case 'PLANNING':
        counts.PLANNED += amount;
        break;
      case 'PAUSED':
        counts.ON_HOLD += amount;
        break;
      case 'DROPPED':
        counts.DROPPED += amount;
        break;
      case 'COMPLETED':
        counts.COMPLETED += amount;
        break;
    }
  }
  return counts;
}
