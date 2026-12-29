// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { useWatchProviderState } from './useWatchProviderState';

function AudioChoice({ id }: { id: string }) {
  const { playbackAudio, setPlaybackAudio } = useWatchProviderState(id);
  return (
    <button onClick={() => setPlaybackAudio('uk')}>{playbackAudio}</button>
  );
}
it('keeps the selection for the same title and clears it on a new title', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  const root = createRoot(container);
  const render = (id: string) =>
    act(() => {
      root.render(<AudioChoice id={id} />);
    });
  try {
    render('1');
    expect(container.textContent).toBe('ja');
    act(() => {
      container.querySelector('button')!.click();
    });
    render('1');
    expect(container.textContent).toBe('uk');
    render('2');
    expect(container.textContent).toBe('ja');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
