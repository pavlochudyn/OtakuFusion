import type { Status } from '@/features/watch/lib/list';
export function advance(
  old: { progress: number; status: Status } | null,
  progress: number,
  total?: number | null
) {
  if (
    !Number.isSafeInteger(progress) ||
    progress < 1 ||
    progress > 100000 ||
    (total && progress > total) ||
    progress <= (old?.progress ?? 0)
  )
    return null;
  const status: Status =
    old?.status === 'COMPLETED' || progress === total
      ? 'COMPLETED'
      : 'WATCHING';
  return { status, progress };
}
