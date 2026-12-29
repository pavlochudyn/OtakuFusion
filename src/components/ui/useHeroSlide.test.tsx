// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { useHeroSlide } from './useHeroSlide';
function setup(reduced = false) {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  const el = document.createElement('div');
  const root = createRoot(el);
  function Test() {
    const { selected, index, select } = useHeroSlide(3);
    return (
      <>
        {[0, 1, 2].map((n) => (
          <button key={n} onClick={() => select(n)} />
        ))}
        {selected}:{index}
      </>
    );
  }
  act(() => root.render(<Test />));
  return {
    el,
    click: (n: number) => act(() => el.querySelectorAll('button')[n].click()),
    close: () => act(() => root.unmount()),
  };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it('updates the selection immediately and skips intermediate slides', () => {
  const { el, click, close } = setup();
  click(1);
  expect(el.textContent).toBe('1:0');
  act(() => vi.advanceTimersByTime(95));
  click(2);
  act(() => vi.advanceTimersByTime(55));
  expect(el.textContent).toBe('2:2');
  click(1);
  click(2);
  act(() => vi.advanceTimersByTime(200));
  expect(el.textContent).toBe('2:2');
  close();
});
it('switches immediately with reduced motion', () => {
  const { el, click, close } = setup(true);
  click(2);
  expect(el.textContent).toBe('2:2');
  close();
});
