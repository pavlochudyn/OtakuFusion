import { it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import About from '@/app/about/page';
import Policy from '@/app/privacy-policy/page';
import texts from '@/i18n/locales/en/common.json';
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      key.split('.').reduce((value, k) => Reflect.get(value, k), texts),
  }),
}));
it('shows project features and contact links', () => {
  const html = renderToStaticMarkup(<About />);
  expect(html).toContain(texts.about.s3i7);
  expect(html).toContain('github.com/pavlochudyn');
});
it('links to all ten visible policy sections', () => {
  const html = renderToStaticMarkup(<Policy />);
  for (let i = 1; i <= 10; i++) {
    expect(html).toContain('href="#policy-' + i + '"');
    expect(html).toContain('id="policy-' + i + '"');
  }
  expect(html).toContain(texts.privacy.effectiveDate);
});
