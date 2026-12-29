import type Artplayer from 'artplayer';
const key = 'way:player:autoplay';
const preferences = new WeakMap<Artplayer, boolean>();
export function autoplayEnabled(art: Artplayer) {
  const value = preferences.get(art);
  if (value !== undefined) return value;
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}
export function bindAutoplay(art: Artplayer, button: HTMLButtonElement) {
  const render = () =>
    button.setAttribute('aria-checked', String(autoplayEnabled(art)));
  render();
  const toggle = (event: Event) => {
    event.stopPropagation();
    const enabled = !autoplayEnabled(art);
    preferences.set(art, enabled);
    try {
      localStorage.setItem(key, enabled ? 'on' : 'off');
    } catch {
      /* Keep the in-memory preference. */
    }
    render();
  };
  button.addEventListener('click', toggle);
  return () => button.removeEventListener('click', toggle);
}
