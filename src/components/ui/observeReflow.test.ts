// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { observeReflow } from './observeReflow';
afterEach(() => {
  vi.unstubAllGlobals();
});
it('moves retained cards on insertion and cancels motion when reduced motion changes', async () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => media);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  const root = document.createElement('div');
  root.innerHTML =
    '<section class="av-grid"><article class="av-tile"></article></section>';
  const grid = root.firstElementChild!;
  const card = grid.firstElementChild!;
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ cancel }));
  Object.defineProperties(card, {
    offsetWidth: { value: 90 },
    offsetTop: { value: 0 },
    offsetLeft: { get: () => (grid.firstElementChild === card ? 0 : 100) },
    animate: { value: animate },
  });
  const dispose = observeReflow(root);
  grid.prepend(document.createElement('article'));
  await Promise.resolve();
  expect(animate).toHaveBeenCalledWith(
    [
      { transform: 'translate3d(-100px,0px,0)' },
      { transform: 'translate3d(0,0,0)' },
    ],
    expect.anything()
  );
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  expect(cancel).toHaveBeenCalledOnce();
  grid.firstElementChild?.remove();
  await Promise.resolve();
  expect(animate).toHaveBeenCalledOnce();
  dispose();
});
