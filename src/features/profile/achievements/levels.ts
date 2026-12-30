export type Badge = {
  id: string;
  group: number;
  name: string;
  unit: string;
  value: number;
  steps: number[];
  poster?: string;
};
export type Earned = { badge: string; level: number; unlockedAt: Date };
export function evaluate(badges: Badge[], history: Earned[]) {
  const best = new Map<string, Earned>();
  for (const row of history)
    if ((best.get(row.badge)?.level ?? 0) < row.level) best.set(row.badge, row);
  const missing: { badge: string; level: number }[] = [];
  const items = badges.map((b) => {
    const saved = best.get(b.id);
    const before = saved?.level ?? 0;
    const level = Math.max(before, b.steps.filter((n) => b.value >= n).length);
    for (let i = before + 1; i <= level; i++)
      missing.push({ badge: b.id, level: i });
    const goal = b.steps[level] ?? b.steps.at(-1)!;
    return {
      ...b,
      level,
      goal,
      ratio: level === b.steps.length ? 1 : Math.min(1, b.value / goal),
      date: saved?.unlockedAt.getTime() ?? 0,
    };
  });
  return { items, missing };
}
export function episodes(
  rows: { animeId: number; progress: number }[],
  local: Map<number, number>
) {
  const totals = new Map(local);
  for (const row of rows)
    totals.set(
      row.animeId,
      Math.max(row.progress, local.get(row.animeId) ?? 0)
    );
  return totals;
}
