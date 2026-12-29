// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { UserMenu } from './user-menu';
vi.mock('next/navigation', () => ({
  usePathname: () => '/profile/favorites',
  useSearchParams: () => new URLSearchParams('tab=lists'),
  useRouter: () => ({}),
}));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({}) }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
it('opens the account panel, navigates links and closes on Escape or outside click', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const press = async (key: string) =>
    act(async () => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true })
      );
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
    });
  try {
    await act(async () =>
      root.render(
        <UserMenu user={{ username: 'demo', email: '', role: 'user' }} />
      )
    );
    const trigger = host.querySelector('button')!;
    trigger.focus();
    await act(async () => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await press('ArrowDown');
    expect(document.activeElement?.getAttribute('href')).toBe('/profile');
    await press('ArrowDown');
    expect(document.activeElement?.getAttribute('aria-current')).toBe('page');
    await press('Escape');
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await act(async () => trigger.click());
    await act(async () => {
      document.body.dispatchEvent(
        new MouseEvent('mousedown', { bubbles: true })
      );
    });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
