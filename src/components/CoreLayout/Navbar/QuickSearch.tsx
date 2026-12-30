'use client';
import { RetryButton } from '@/components/ui/RetryButton';
import { matchesKind } from '@/shared/search/filter-kind';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RemoteImage } from '@/components/ui/RemoteImage';
import Link from 'next/link';
import { Clock3, Search, X, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { useAnimeSearchQuery } from '@/hooks/queries';
import { useDebounce } from '@/hooks/useDebounce';
import { ANIME_SEARCH_MIN_QUERY_LENGTH } from '@/lib/api/anime-search';
const storage = 'anivey.recentSearches';
export function QuickSearch({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation('common'),
    router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [recent, save] = useState<string[]>([]),
    [query, change] = useState(''),
    [active, select] = useState(-1),
    [kind, filter] = useState('');
  const q = query.trim(),
    term = useDebounce(q, 180),
    ready = term.length >= ANIME_SEARCH_MIN_QUERY_LENGTH && q === term;
  const { data, isPlaceholderData, isPending, isError, isFetching, refetch } =
    useAnimeSearchQuery(term, {
      enabled: ready,
    });
  const items =
    ready && !isPlaceholderData
      ? (data ?? []).filter((x) => matchesKind(x, kind)).slice(0, 7)
      : [];
  const all =
    '/search?' + new URLSearchParams({ keyword: q, ...(kind ? { kind } : {}) });
  function record(values: string[]) {
    save(values);
    try {
      localStorage.setItem(storage, JSON.stringify(values));
    } catch {}
  }
  function finish() {
    if (q.length >= 2)
      record(
        [q, ...recent.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(
          0,
          6
        )
      );
    dialog.current?.close();
  }
  function open() {
    onOpen();
    change('');
    select(-1);
    filter('');
    try {
      const values = JSON.parse(localStorage.getItem(storage) ?? '[]');
      if (Array.isArray(values))
        save(
          values
            .filter((x) => typeof x === 'string' && x.length <= 100)
            .slice(0, 6)
        );
    } catch {}
    dialog.current?.showModal();
    input.current?.focus();
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      const command = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';

      if (
        (!command && (e.key !== '/' || e.ctrlKey || e.metaKey)) ||
        e.isComposing ||
        e.repeat ||
        e.altKey ||
        e.defaultPrevented ||
        document.querySelector('dialog[open]') ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.closest('input,textarea,select,[role=textbox]')))
      )
        return;
      e.preventDefault();
      open();
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  });
  return (
    <>
      <button
        className="av-search-trigger"
        aria-label={t('search.aria')}
        aria-haspopup="dialog"
        data-way-tip="center"
        aria-keyshortcuts="/ Control+k Meta+k"
        onClick={open}
      >
        <Search size={18} />
        <span>{t('nav.find')}</span>
        <kbd>/</kbd>
      </button>
      <dialog
        ref={dialog}
        onClose={() => change('')}
        className="av-quick"
        aria-label={t('search.aria')}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className="av-field">
            <Search size={20} />
            <input
              ref={input}
              role="combobox"
              aria-label={t('search.aria')}
              aria-controls="av-hits"
              aria-expanded={!!items.length}
              aria-activedescendant={
                items[active] ? 'hit-' + active : undefined
              }
              autoComplete="off"
              maxLength={100}
              placeholder={t('search.placeholder')}
              value={query}
              onChange={(e) => {
                change(e.target.value);
                select(-1);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter' && q.length >= 2) {
                  e.preventDefault();
                  finish();
                  router.push(
                    items[active] ? '/watch/' + items[active].id : all
                  );
                }
                if (items.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
                  e.preventDefault();
                  const n =
                    e.key === 'ArrowDown'
                      ? (active + 1) % items.length
                      : active <= 0
                        ? items.length - 1
                        : active - 1;
                  select(n);
                  document
                    .getElementById('hit-' + n)
                    ?.scrollIntoView({ block: 'nearest' });
                }
              }}
            />
            <button
              aria-label={t('nav.closeSearch')}
              onClick={() => dialog.current?.close()}
            >
              Esc
            </button>
          </div>
          <div className="av-filters">
            {['', 'TV', 'MOVIE', 'ua'].map((k, i) => (
              <button
                key={k}
                aria-pressed={kind === k}
                onClick={() => {
                  filter(k);
                  select(-1);
                  input.current?.focus();
                }}
              >
                {t('nav.' + ['all', 'tv', 'movies', 'ua'][i])}
              </button>
            ))}
          </div>
          {!q && (
            <div className="av-history">
              {recent.length ? (
                <>
                  <strong>{t('nav.recent')}</strong>
                  {recent.map((x) => (
                    <div key={x}>
                      <button
                        onClick={() => {
                          select(-1);
                          change(x);
                          input.current?.focus();
                        }}
                      >
                        <Clock3 size={15} />
                        {x}
                      </button>
                      <button
                        aria-label={t('nav.remove') + ' ' + x}
                        onClick={() => record(recent.filter((y) => y !== x))}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </>
              ) : (
                <p>{t('nav.hint')}</p>
              )}
            </div>
          )}
          <div role="status" aria-live="polite">
            {q && !items.length && (
              <p>
                {q.length < 2
                  ? t('search.minChars', { count: 2 })
                  : !ready || isPlaceholderData || isPending
                    ? t('search.searching')
                    : isError
                      ? t('search.unavailable')
                      : t('search.noMatches')}
              </p>
            )}
          </div>
          {ready && isError && (
            <RetryButton busy={isFetching} retry={refetch}>
              {t('actions.retry')}
            </RetryButton>
          )}
          <div role="listbox" id="av-hits" aria-label={t('search.aria')}>
            {items.map((x, i) => (
              <Link
                role="option"
                aria-selected={active === i}
                id={'hit-' + i}
                key={x.id}
                prefetch={active === i}
                onMouseEnter={() => select(i)}
                href={'/watch/' + x.id}
                onClick={finish}
              >
                {x.poster && (
                  <RemoteImage
                    src={x.poster}
                    width={44}
                    height={62}
                    alt=""
                    decoding="async"
                  />
                )}
                <div>
                  <b>{x.title}</b>
                  <small>
                    {[x.titleUk, x.japanese_title].find(
                      (v) => v && v !== x.title
                    )}
                  </small>
                  <small>
                    {[
                      x.tvInfo.showType,
                      x.year,
                      x.tvInfo.episodeTotal &&
                        t('search.ep', { number: x.tvInfo.episodeTotal }),
                      x.teams?.length ? t('nav.ua') : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </div>
                {!!x.score && <em>★ {x.score / 10}</em>}
              </Link>
            ))}
          </div>
          <Link
            className="av-all"
            href={q.length >= 2 ? all : '/anime'}
            onClick={finish}
          >
            {t(q.length >= 2 ? 'nav.results' : 'nav.catalog')}
            <ArrowRight size={16} />
          </Link>
          <div className="way-search-keys">
            <kbd>↑ ↓</kbd> {t('search.navigate')} <kbd>Enter</kbd>{' '}
            {t('search.open')} <kbd>Esc</kbd> {t('search.close')}
          </div>
        </div>
      </dialog>
    </>
  );
}
