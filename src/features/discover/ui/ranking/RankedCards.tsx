import { use } from 'react';
import { ErrorState } from '@/components/ui/states/ErrorState';
import { Card } from '@/features/catalog/ui/Card/Card';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';

type Tail = { first: number; extra: Promise<AnimeInfo[] | null> };

export function Total({ first, extra }: Tail) {
  return <> · {first + (use(extra)?.length ?? 0)}</>;
}
export function ExtraCards({ first, extra }: Tail) {
  const items = use(extra);
  return items ? (
    <RankedCards items={items} top offset={first} />
  ) : (
    <ErrorState />
  );
}
export function RankedCards({
  items,
  top,
  offset = 0,
}: {
  items: AnimeInfo[];
  top: boolean;
  offset?: number;
}) {
  return (
    <>
      {items.map((a, i) => (
        <div key={a.id}>
          {top && <b>#{offset + i + 1}</b>}
          <Card anime={a} posterEager={offset + i < 7} />
        </div>
      ))}
    </>
  );
}
export function Slots() {
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} aria-hidden className="way-placeholder way-bone" />
      ))}
    </>
  );
}
