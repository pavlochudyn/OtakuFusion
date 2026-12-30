import { afterEach, expect, it } from 'vitest';
import i18n, { loadLocale } from './config';
import de from './locales/de/common.json';
import en from './locales/en/common.json';
import uk from './locales/uk/common.json';
import { localizeMessage } from './localize-message';
import { relativeTime } from './relative-time';

const keys = (value: object, path = ''): string[] =>
  Object.entries(value).flatMap(([key, item]) =>
    typeof item === 'object'
      ? keys(item, path + key + '.')
      : [(path + key).replace(/_(one|few|many|other)$/, '')]
  );
const unique = (value: object) => [...new Set(keys(value))].sort();
afterEach(() => i18n.changeLanguage('en'));

it('keeps the same texts in every language', () => {
  expect(unique(uk)).toEqual(unique(en));
  expect(unique(de)).toEqual(unique(en));
});

it('translates known API messages and keeps unknown ones', async () => {
  await loadLocale('uk');
  await i18n.changeLanguage('uk');
  expect(localizeMessage('Username already taken.')).toBe(
    'Це ім’я вже зайняте.'
  );
  expect(localizeMessage('Something new')).toBe('Something new');
});

it('uses the plural forms of the language', async () => {
  await loadLocale('uk');
  await i18n.changeLanguage('uk');
  expect([1, 3, 5].map((count) => i18n.t('lists.title', { count }))).toEqual([
    '1 тайтл',
    '3 тайтли',
    '5 тайтлів',
  ]);
});

it('formats relative time', () => {
  const now = Date.UTC(2026, 0, 10);
  const ago = (hours: number) => new Date(now - hours * 3600000);
  expect(relativeTime(ago(3), 'en', now)).toBe('3 hours ago');
  expect(relativeTime(ago(24), 'uk', now)).toBe('учора');
});
