// @vitest-environment jsdom
import { act, type ImgHTMLAttributes } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { SlideArt } from './SlideArt';
vi.mock('next/image', () => ({
  default: ({
    src,
    onLoad,
    onTransitionEnd,
    ...props
  }: Pick<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
    onLoad?: () => void;
    onTransitionEnd?: () => void;
  }) => (
    <span
      data-src={src}
      data-ready={Reflect.get(props, 'data-ready')}
      onClick={onLoad}
      onTransitionEnd={onTransitionEnd}
    />
  ),
}));
it('keeps the previous image during rapid changes and releases it after the fade', () => {
  const el = document.createElement('div'),
    root = createRoot(el);
  const render = (src: string) =>
    act(() => root.render(<SlideArt src={src} />));
  const frames = () =>
    Array.from(el.children, (n) => n.getAttribute('data-src'));
  render('a');
  render('b');
  render('c');
  expect(frames()).toEqual(['a', 'c']);
  render('a');
  expect(frames()).toEqual(['a']);
  render('d');
  act(() => el.querySelector<HTMLElement>('[data-src=d]')!.click());
  expect(el.lastElementChild?.getAttribute('data-ready')).toBe('true');
  act(() => {
    el.lastElementChild?.dispatchEvent(
      new Event('transitionend', { bubbles: true })
    );
  });
  expect(frames()).toEqual(['d']);
  act(() => root.unmount());
});
