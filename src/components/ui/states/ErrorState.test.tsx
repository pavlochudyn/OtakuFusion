// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { ErrorState } from './ErrorState';
const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}));
it('offers a local retry and falls back to refreshing server data', () => {
  const el = document.createElement('div'),
    root = createRoot(el),
    retry = vi.fn();
  act(() => root.render(<ErrorState message="Unavailable" onRetry={retry} />));
  expect(el.querySelector('[role=alert]')?.textContent).toContain(
    'Unavailable'
  );
  act(() => el.querySelector('button')!.click());
  expect(retry).toHaveBeenCalledOnce();
  expect(refresh).not.toHaveBeenCalled();
  act(() => root.render(<ErrorState />));
  act(() => el.querySelector('button')!.click());
  expect(refresh).toHaveBeenCalledOnce();
  act(() => root.unmount());
});
