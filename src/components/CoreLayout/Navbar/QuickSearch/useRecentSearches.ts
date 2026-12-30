import { useState } from 'react';

const storage = 'anivey.recentSearches';

/** The last six searches, kept in this browser. */
export function useRecentSearches() {
  const [recent, save] = useState<string[]>([]);
  function record(values: string[]) {
    save(values);
    try {
      localStorage.setItem(storage, JSON.stringify(values));
    } catch {}
  }
  function add(q: string) {
    record(
      [q, ...recent.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(
        0,
        6
      )
    );
  }
  function remove(q: string) {
    record(recent.filter((x) => x !== q));
  }
  function load() {
    try {
      const values = JSON.parse(localStorage.getItem(storage) ?? '[]');
      if (Array.isArray(values))
        save(
          values
            .filter((x) => typeof x === 'string' && x.length <= 100)
            .slice(0, 6)
        );
    } catch {}
  }
  return { recent, add, remove, load };
}
