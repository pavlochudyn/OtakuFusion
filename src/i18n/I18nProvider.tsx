'use client';

import { useEffect, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';

import i18n, { loadLocale } from './config';
import {
  detectLocale,
  LOCALE_STORAGE_KEY,
  parseAppLocale,
  type AppLocale,
} from './locales';

function initialLocale(): AppLocale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved) return parseAppLocale(saved);
  } catch {
    /* private mode: fall back to the browser language */
  }
  return detectLocale(navigator.languages ?? []);
}

let requested: AppLocale | null = null;

export async function changeAppLocale(locale: AppLocale): Promise<void> {
  const next = parseAppLocale(locale);
  requested = next;
  try {
    await loadLocale(next);
  } catch {
    // Offline or a stale deployment: keep the current language.
    return;
  }
  // A newer choice was made while this dictionary was loading.
  if (requested !== next) return;
  await i18n.changeLanguage(next);
  document.documentElement.lang = next;
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, next);
  } catch {
    /* ignore quota / private mode */
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const stored = initialLocale();
    if (stored !== i18n.language) {
      void changeAppLocale(stored);
    } else {
      document.documentElement.lang = stored;
    }
  }, []);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
