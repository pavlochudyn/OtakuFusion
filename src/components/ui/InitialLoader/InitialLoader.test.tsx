/**
 * @vitest-environment jsdom
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { InitialLoader } from './InitialLoader';

describe('InitialLoader', () => {
  let container: HTMLDivElement;
  let root: Root;

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('shows a single accessible loading state in nested content', () => {
    container = document.createElement('div');
    root = createRoot(container);
    act(() => root.render(<InitialLoader variant="container" />));
    expect(
      container.querySelectorAll('[role=status][aria-busy=true]')
    ).toHaveLength(1);
    expect(
      container.querySelector('.loader-wrapper--container .way-progress')
    ).not.toBeNull();
  });
});
