import { describe, expect, it } from 'vitest';

import { detectLocale, parseAppLocale } from './locales';

describe('parseAppLocale', () => {
  it('accepts en, uk and de', () => {
    expect(parseAppLocale('en')).toBe('en');
    expect(parseAppLocale('uk')).toBe('uk');
    expect(parseAppLocale('de')).toBe('de');
  });

  it('falls back to en', () => {
    expect(parseAppLocale(null)).toBe('en');
    expect(parseAppLocale('fr')).toBe('en');
  });
});

describe('detectLocale', () => {
  it('uses the first supported browser language', () => {
    expect(detectLocale(['uk-UA', 'en-US'])).toBe('uk');
    expect(detectLocale(['fr-FR', 'de-AT', 'en'])).toBe('de');
  });

  it('falls back to en', () => {
    expect(detectLocale(['fr'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });
});
