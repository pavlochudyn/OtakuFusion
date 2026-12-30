// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { revealOnScroll } from './revealOnScroll';

let notify: (target: Element, isIntersecting: boolean) => void;
const animate = vi.fn(() => ({ cancel: vi.fn() }));

beforeEach(() => {
  animate.mockClear();
  vi.stubGlobal('matchMedia', () =>
    Object.assign(new EventTarget(), { matches: false })
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(run: (entries: unknown[]) => void) {
        notify = (target, isIntersecting) => run([{ target, isIntersecting }]);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});
afterEach(() => {
  delete document.documentElement.dataset.wayMotion;
  vi.unstubAllGlobals();
});

function page() {
  const root = document.createElement('div');
  root.innerHTML = '<article class="av-tile"></article>';
  const card = root.firstElementChild as HTMLElement;
  Object.defineProperty(card, 'animate', { value: animate });
  return { root, card };
}

it('hides a card below the fold and shows it once it is reached', () => {
  const { root, card } = page();
  const stop = revealOnScroll(root);
  notify(card, false);
  expect(card.dataset.wait).toBe('');
  notify(card, true);
  expect(card.dataset.wait).toBeUndefined();
  expect(animate).toHaveBeenCalledTimes(1);
  stop();
});

it('leaves a card that is already on screen alone', () => {
  const { root, card } = page();
  const stop = revealOnScroll(root);
  notify(card, true);
  expect(card.dataset.wait).toBeUndefined();
  expect(animate).not.toHaveBeenCalled();
  stop();
});

it('never leaves a card hidden after it stops', () => {
  const { root, card } = page();
  const stop = revealOnScroll(root);
  notify(card, false);
  stop();
  expect(card.dataset.wait).toBeUndefined();
});
