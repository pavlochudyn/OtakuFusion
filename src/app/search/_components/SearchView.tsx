'use client';

import { matchesKind } from '@/shared/search/filter-kind';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ANIME_SEARCH_MIN_QUERY_LENGTH } from '@/lib/api/anime-search';
import { useDebounce } from '@/hooks/useDebounce';
import { useAnimeSearchQuery } from '@/hooks/queries';
import { useTranslation } from '@/i18n/useTranslation';

import { SearchData } from './SearchData';
import './search-page.scss';

interface SearchViewProps {
  initialKeyword: string;
}

export function SearchView({ initialKeyword }: SearchViewProps) {
  const { t } = useTranslation('common');
  const [query, setQuery] = useState(initialKeyword);
  const debouncedQuery = useDebounce(query, 250);

  const searchParams = useSearchParams();

  const kind = searchParams.get('kind') ?? '';
  const trimmed = query.trim();
  const debouncedTrimmed = debouncedQuery.trim();
  const isTyping = trimmed !== debouncedTrimmed;
  const meetsMinLength =
    debouncedTrimmed.length >= ANIME_SEARCH_MIN_QUERY_LENGTH;

  const {
    data: results,
    isPending,
    isError,
    refetch,
    isFetching,
  } = useAnimeSearchQuery(debouncedQuery, {
    enabled: meetsMinLength,
  });

  useEffect(() => {
    const currentKeyword = searchParams.get('keyword')?.trim() ?? '';
    if (currentKeyword === debouncedTrimmed) return;
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedTrimmed) {
      params.set('keyword', debouncedTrimmed);
    } else {
      params.delete('keyword');
    }

    window.history.replaceState(null, '', '/search?' + params);
  }, [debouncedTrimmed, searchParams]);

  return (
    <div className="search-page">
      <div className="search-page__hero">
        <div className="search-page__input-wrap">
          <input
            type="search"
            maxLength={100}
            placeholder={t('search.placeholder')}
            autoFocus
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="search-page__input"
            aria-label={t('search.aria')}
          />
        </div>
      </div>

      <div className="av-page-filters">
        {['', 'TV', 'MOVIE', 'ua'].map((k, i) => (
          <button
            key={k}
            aria-pressed={kind === k}
            onClick={() => {
              const params = new URLSearchParams(searchParams.toString());
              if (k) params.set('kind', k);
              else params.delete('kind');
              window.history.replaceState(null, '', '/search?' + params);
            }}
          >
            {t('nav.' + ['all', 'tv', 'movies', 'ua'][i])}
          </button>
        ))}
      </div>
      <SearchData
        keyword={debouncedTrimmed}
        results={results?.filter((x) => matchesKind(x, kind))}
        isPending={isPending}
        isError={isError}
        onRetry={() => void refetch()}
        isFetching={isFetching}
        isTyping={isTyping && meetsMinLength}
      />
    </div>
  );
}
