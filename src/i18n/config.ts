'use client';

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.json';
import { DEFAULT_LOCALE, type AppLocale } from './locales';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: { common: enCommon },
    },
    lng: DEFAULT_LOCALE,
    fallbackLng: DEFAULT_LOCALE,
    ns: ['common'],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    returnNull: false,
  });
}

// English ships with the app because it is also the fallback.
const loaders = {
  uk: () => import('./locales/uk/common.json'),
  de: () => import('./locales/de/common.json'),
};

/** Downloads the dictionary of a language once, before switching to it. */
export async function loadLocale(locale: AppLocale): Promise<void> {
  if (locale === 'en' || i18n.hasResourceBundle(locale, 'common')) return;
  const { default: texts } = await loaders[locale]();
  i18n.addResourceBundle(locale, 'common', texts);
}

export default i18n;
