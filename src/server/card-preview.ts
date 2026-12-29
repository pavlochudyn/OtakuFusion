import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';

// The hover panel shows four lines. Keep policy metadata and localized titles intact.
export function cardPreview(item: AnimeInfo): AnimeInfo {
  const text = item.description;
  if (!text || text.length <= 200) return item;
  const preview = text.slice(0, 200).replace(/[\uD800-\uDBFF]$/, '');
  return { ...item, description: preview.trimEnd() + '…' };
}
