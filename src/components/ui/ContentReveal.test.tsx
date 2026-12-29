// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { ContentReveal } from './ContentReveal';

it('keeps the reveal target mounted when page data changes', async () => {
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = (count: number) =>
    act(async () => {
      root.render(
        <ContentReveal>
          <section>{count}</section>
        </ContentReveal>
      );
    });
  await render(1);
  const target = host.querySelector('.way-route > section');
  await render(2);
  expect(target?.textContent).toBe('2');
  expect(host.querySelector('section')).toBe(target);
  await act(async () => root.unmount());
});
