'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useTranslation as useBaseTranslation } from 'react-i18next';
import { DEFAULT_LOCALE } from './locales';

const subscribe = () => () => {};

/**
 * The server always renders English. A page section can hydrate after the
 * visitor's language is already active, so it has to match that English HTML
 * first. React renders it again in the chosen language right after hydration.
 */
export function useTranslation(ns?: 'common') {
  const current = useBaseTranslation(ns);
  const hydrating = useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );
  const { i18n } = current;
  const mismatch = hydrating && !!i18n && i18n.language !== DEFAULT_LOCALE;
  const english = useMemo(
    () =>
      mismatch
        ? {
            t: i18n.getFixedT(DEFAULT_LOCALE, ns ?? 'common'),
            i18n: Object.create(i18n, {
              language: { value: DEFAULT_LOCALE },
            }) as typeof i18n,
          }
        : null,
    [mismatch, i18n, ns]
  );
  return { ...current, ...english };
}
