'use client';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { pageHref, pageList } from './page-list';
import './Pagination.scss';

type Props = {
  /** Address of the first page, with its other parameters. */
  base: string;
  page: number;
  /** Leave out when the source cannot tell how long the list is. */
  last?: number;
  more?: boolean;
  /** Takes over a plain click. Opening in a new tab still uses the link. */
  onPage?: (page: number) => void;
};

/** Links are not prefetched: every page of a list costs a catalogue request. */
export function Pagination({ base, page, last, more, onPage }: Props) {
  const { t } = useTranslation('common');
  const next = more ?? (last !== undefined && page < last);
  if (page === 1 && !next) return null;

  const link = (n: number) => ({
    href: pageHref(base, n),
    prefetch: false,
    onNavigate: onPage
      ? (event: { preventDefault: () => void }) => {
          event.preventDefault();
          onPage(n);
        }
      : undefined,
  });
  return (
    <nav className="way-pages" aria-label={t('pages.label')}>
      {page > 1 && (
        <Link {...link(page - 1)} rel="prev" aria-label={t('actions.previous')}>
          <ChevronLeft size={18} aria-hidden />
        </Link>
      )}
      {pageList(page, last, next).map((n, i) =>
        n === 'gap' ? (
          <span key={'gap' + i} aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={n}
            {...link(n)}
            aria-label={t('pages.page', { number: n })}
            aria-current={n === page ? 'page' : undefined}
          >
            {n}
          </Link>
        )
      )}
      {next && (
        <Link {...link(page + 1)} rel="next" aria-label={t('actions.next')}>
          <ChevronRight size={18} aria-hidden />
        </Link>
      )}
    </nav>
  );
}
