'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { cn } from '@/lib/utils';
import './Pagination.scss';

import {
  computeVisiblePageIndices,
  PAGINATION_MARGIN_PAGES,
  PAGINATION_PAGE_RANGE,
} from './pagination/computeVisiblePageIndices';

type PaginationProps = {
  pageCount: number;
  currentPage: number;
};

export function Pagination({
  pageCount = 0,
  currentPage = 1,
}: PaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedZeroBased = Math.max(
    0,
    Math.min(currentPage - 1, pageCount - 1)
  );

  const hrefForPage = useCallback(
    (page1Based: number) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set('page', String(page1Based));
      const q = next.toString();
      return q ? `${pathname}?${q}` : pathname;
    },
    [pathname, searchParams]
  );

  const slots = useMemo(
    () =>
      computeVisiblePageIndices(
        pageCount,
        selectedZeroBased,
        PAGINATION_PAGE_RANGE,
        PAGINATION_MARGIN_PAGES
      ),
    [pageCount, selectedZeroBased]
  );

  if (pageCount === 0) return null;

  const isPreviousDisabled = selectedZeroBased <= 0;
  const isNextDisabled = selectedZeroBased >= pageCount - 1;

  return (
    <nav aria-label="Pagination" className="pagination-nav">
      <ul className="pagination">
        <li className={cn('previous', isPreviousDisabled && 'disabled')}>
          <Link
            className={cn(isPreviousDisabled && 'disabled')}
            href={
              isPreviousDisabled
                ? hrefForPage(selectedZeroBased + 1)
                : hrefForPage(selectedZeroBased)
            }
            tabIndex={isPreviousDisabled ? -1 : 0}
            aria-disabled={isPreviousDisabled ? 'true' : 'false'}
            aria-label="Previous page"
            onClick={isPreviousDisabled ? (e) => e.preventDefault() : undefined}
          >
            &lt;
          </Link>
        </li>

        {slots.map((slot, i) =>
          slot === null ? (
            <li key={`ellipsis-${i}`} className="break" aria-hidden>
              <span className="pagination__ellipsis">…</span>
            </li>
          ) : (
            <li
              key={slot}
              className={cn(slot === selectedZeroBased && 'active')}
            >
              <Link
                href={hrefForPage(slot + 1)}
                tabIndex={slot === selectedZeroBased ? -1 : 0}
                aria-label={
                  slot === selectedZeroBased
                    ? `Page ${slot + 1} is your current page`
                    : `Go to page ${slot + 1}`
                }
                aria-current={slot === selectedZeroBased ? 'page' : undefined}
                onClick={
                  slot === selectedZeroBased
                    ? (e) => e.preventDefault()
                    : undefined
                }
              >
                {slot + 1}
              </Link>
            </li>
          )
        )}

        <li className={cn('next', isNextDisabled && 'disabled')}>
          <Link
            className={cn(isNextDisabled && 'disabled')}
            href={
              isNextDisabled
                ? hrefForPage(selectedZeroBased + 1)
                : hrefForPage(selectedZeroBased + 2)
            }
            tabIndex={isNextDisabled ? -1 : 0}
            aria-disabled={isNextDisabled ? 'true' : 'false'}
            aria-label="Next page"
            onClick={isNextDisabled ? (e) => e.preventDefault() : undefined}
          >
            &gt;
          </Link>
        </li>
      </ul>
    </nav>
  );
}
