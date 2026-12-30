// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { ProfileCache, ProfileSlot, Visit, type Pane } from './ProfileCache';
import { profilePane } from './profilePane';
let owner = 'first';
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: { id: owner } }),
}));
it('retains the exact DOM and form state across routes, clears it for another account', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const element = document.body.appendChild(document.createElement('main'));
  const root = createRoot(element);
  async function show(pane?: Pane, ready = true) {
    await act(async () =>
      root.render(
        <ProfileCache>
          {pane && (
            <>
              <ProfileSlot pane={pane} fallback={<span>pending</span>} />
              {ready && (
                <Visit pane={pane} owner={owner}>
                  <input aria-label={pane} />
                </Visit>
              )}
            </>
          )}
        </ProfileCache>
      )
    );
  }
  try {
    await show('lists', false);
    expect(element.textContent).toBe('pending');
    await show('lists');
    const input = element.querySelector('input')!;
    input.value = 'Bleach';
    await show('awards');
    expect(element.querySelector('input')).not.toBe(input);
    await show();
    expect(element.children.length).toBe(0);
    await show('lists', false);
    expect(element.querySelector('input')).toBe(input);
    expect(input.value).toBe('Bleach');
    await show('lists');
    expect(element.querySelector('input')).toBe(input);
    await show('stats')
await show('history')
await show('favorites')
await show('lists',false)
expect(element.textContent).toBe('pending')
await show('lists')
owner = 'second';
    await show('lists', false);
    expect(element.textContent).toBe('pending');
    await show('lists');
    expect(element.querySelector('input')?.value).toBe('');
  } finally {
    await act(async () => root.unmount());
    element.remove();
    vi.unstubAllGlobals();
  }
});
it('keeps library tabs independent and excludes unrelated pages', () => {
  expect(profilePane('/profile/favorites', 'lists')).toBe('lists');
  expect(profilePane('/profile/favorites', 'history')).toBe('history');
  expect(profilePane('/profile/favorites')).toBe('favorites');
  expect(profilePane('/profile/manage')).toBeNull();
  expect(profilePane('/profile/other')).toBeNull();
});
