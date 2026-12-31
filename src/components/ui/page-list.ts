/**
 * Page numbers around the current one, with 'gap' where numbers are skipped.
 * `last` is absent when the source cannot tell how long the list is.
 */
export function pageList(page: number, last?: number, more = false) {
  const end = last ?? (more ? page + 1 : page);
  const shown = new Set([1, page - 1, page, page + 1]);
  if (last) shown.add(last);
  // Near an edge show a few more, so the row keeps its length.
  if (page <= 3) for (const n of [2, 3, 4]) if (n <= end) shown.add(n);
  if (last && page >= last - 2)
    for (const n of [last - 3, last - 2, last - 1]) shown.add(n);

  const numbers = [...shown]
    .filter((n) => n >= 1 && n <= end)
    .sort((a, b) => a - b);
  const list: (number | 'gap')[] = [];
  for (const n of numbers) {
    const previous = list.at(-1);
    if (typeof previous === 'number' && n - previous === 2) list.push(n - 1);
    else if (typeof previous === 'number' && n - previous > 2) list.push('gap');
    list.push(n);
  }
  if (!last && more) list.push('gap');
  return list;
}

export function pageHref(base: string, page: number) {
  if (page === 1) return base;
  return base + (base.includes('?') ? '&' : '?') + 'page=' + page;
}
