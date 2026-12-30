export const LOCALE_STORAGE_KEY = 'otakufusion:locale';

export const APP_LOCALES = ['en', 'uk', 'de'] as const;

export type AppLocale = (typeof APP_LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = 'en';

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: 'English',
  uk: 'Українська',
  de: 'Deutsch',
};

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (APP_LOCALES as readonly string[]).includes(value);
}

/** The first language of the browser that the site is translated into. */
export function detectLocale(languages: readonly string[]): AppLocale {
  const codes = languages.map((x) => x.toLowerCase().split('-')[0]);
  return codes.find(isAppLocale) ?? DEFAULT_LOCALE;
}

export function parseAppLocale(value: unknown): AppLocale {
  return isAppLocale(value) ? value : DEFAULT_LOCALE;
}
