// @vitest-environment jsdom
import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import i18n, { loadLocale } from './config';
import { useTranslation } from './useTranslation';

function Label() {
  const { t, i18n } = useTranslation('common');
  return (
    <p>
      {i18n.language}: {t('nav.signIn')}
    </p>
  );
}

it('hydrates English HTML without a mismatch, then shows the chosen language', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  host.innerHTML = renderToString(<Label />);
  expect(host.textContent).toBe('en: Sign in');
  await loadLocale('de');
  await i18n.changeLanguage('de');
  const onRecoverableError = vi.fn();
  const root = await act(async () =>
    hydrateRoot(host, <Label />, { onRecoverableError })
  );
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(host.textContent).toBe('de: Anmelden');
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});
