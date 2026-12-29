import type Artplayer from 'artplayer';
const sizes = [0.85, 1, 1.3];
const colors = ['#ffffff', '#ffe28c', '#93eeff'];
const key = 'way:caption-style';
export function applyCaptionStyle(art: Artplayer) {
  const root = art.template.$player;
  const size = Number(root.dataset.captionSize ?? 1);
  const color = Number(root.dataset.captionColor ?? 0);
  art.subtitle.style({
    fontSize:
      Math.max(14, art.width * (art.width > 500 ? 0.02 : 0.03)) *
        (sizes[size] ?? 1) +
      'px',
    color: colors[color] ?? colors[0],
  });
}
export function attachCaptionStyle(art: Artplayer, layer: HTMLElement) {
  const root = art.template.$player;
  const buttons = layer.querySelectorAll<HTMLButtonElement>('[data-caption]');
  let size = 1,
    color = 0;
  try {
    const stored = localStorage.getItem(key);
    if (stored && /^[012]:[012]$/.test(stored))
      [size, color] = stored.split(':').map(Number);
  } catch {
    /* per player only */
  }
  function render() {
    root.dataset.captionSize = String(size);
    root.dataset.captionColor = String(color);
    buttons.forEach((b) =>
      b.setAttribute(
        'aria-pressed',
        String(b.value === String(b.dataset.caption === 'size' ? size : color))
      )
    );
    applyCaptionStyle(art);
  }
  function select(e: Event) {
    const button = e.currentTarget as HTMLButtonElement;
    if (button.dataset.caption === 'size') size = Number(button.value);
    else color = Number(button.value);
    try {
      localStorage.setItem(key, size + ':' + color);
    } catch {
      /* per player only */
    }
    render();
  }
  buttons.forEach((b) => b.addEventListener('click', select));
  render();
  return () => buttons.forEach((b) => b.removeEventListener('click', select));
}
