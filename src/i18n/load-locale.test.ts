import { expect, it } from 'vitest';
import i18n, { loadLocale } from './config';

it('starts with English and loads other dictionaries on demand', async () => {
  expect(i18n.hasResourceBundle('en', 'common')).toBe(true);
  expect(i18n.hasResourceBundle('uk', 'common')).toBe(false);
  await loadLocale('uk');
  await i18n.changeLanguage('uk');
  expect(i18n.t('nav.signIn')).not.toBe(i18n.t('nav.signIn', { lng: 'en' }));
  expect(i18n.hasResourceBundle('de', 'common')).toBe(false);
});
