import Link from 'next/link';
import { watchSeriesPath } from '@/shared/utils/watch-routes';
import { picture } from './picture';

type Item = { id: string; title: string; poster: string };

/** Card with links to other titles, such as seasons or related anime. */
export function TitleLinks({
  heading,
  count,
  items,
  currentId,
}: {
  heading: string;
  count?: number;
  items: Item[];
  currentId?: string;
}) {
  return (
    <section className="av-card">
      <h2 className="av-title">
        {heading}
        {count !== undefined && (
          <>
            {' '}
            <small>{count}</small>
          </>
        )}
      </h2>
      {items.map((x) => (
        <Link
          className="av-season"
          key={x.id}
          aria-current={x.id === currentId ? 'page' : undefined}
          href={watchSeriesPath(x.id)}
        >
          <i style={picture(x.poster, 128)} />
          <span>{x.title}</span>
        </Link>
      ))}
    </section>
  );
}
