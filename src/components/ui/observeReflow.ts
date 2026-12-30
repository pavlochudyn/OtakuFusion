import { motionEnabled, subscribeMotion } from './motionPreference';
// Position-only FLIP. Read layout in one batch before starting any animations.
const groups =
  '.av-grid, .av-strip, .av-saved-grid, .av-history-grid, .events, .av-directory, .av-ranking > div, .way-board, .av-feed, [data-flow]';
const items = '.av-tile, .av-news, .way-resume';
const timing = { duration: 290, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
type Point = { x: number; y: number };

export function observeReflow(root: HTMLElement) {
  const positions = new WeakMap<HTMLElement, Point>();
  const running = new Map<HTMLElement, Animation>();
  const tracked = new Set<HTMLElement>();
  function stop() {
    running.forEach((animation) => animation.cancel());
    running.clear();
  }
  function measure(parents: Iterable<HTMLElement>, animate: boolean) {
    const moves = new Map<HTMLElement, Point>();
    for (const parent of parents) {
      if (!root.contains(parent)) continue;
      for (const child of parent.children) {
        if (!(child instanceof HTMLElement) || !child.offsetWidth) continue;
        const old = positions.get(child);
        const next = { x: child.offsetLeft, y: child.offsetTop };
        positions.set(child, next);
        if (!animate || !old || (old.x === next.x && old.y === next.y))
          continue;
        const box = child.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) continue;
        const transform = running.has(child)
          ? new DOMMatrixReadOnly(
              getComputedStyle(child).transform.replace('none', '')
            )
          : null;
        moves.set(child, {
          x: old.x - next.x + (transform?.m41 ?? 0),
          y: old.y - next.y + (transform?.m42 ?? 0),
        });
      }
    }
    for (const [el, { x, y }] of moves) {
      running.get(el)?.cancel();
      const animation = el.animate(
        [
          { transform: `translate3d(${x}px,${y}px,0)` },
          { transform: 'translate3d(0,0,0)' },
        ],
        timing
      );
      running.set(el, animation);
      animation.onfinish = () => {
        if (running.get(el) === animation) running.delete(el);
      };
    }
  }
  const size = new ResizeObserver((entries) =>
    measure(
      entries.map((entry) => entry.target as HTMLElement),
      false
    )
  );
  function register(el: HTMLElement, changed: Set<HTMLElement>) {
    if (!tracked.has(el)) {
      tracked.add(el);
      size.observe(el);
    }
    changed.add(el);
  }
  function discover(node: HTMLElement, changed: Set<HTMLElement>) {
    if (node.matches(groups)) register(node, changed);
    if (node.matches(items) && node.parentElement)
      register(node.parentElement, changed);
    if (!node.childElementCount) return;
    node.querySelectorAll<HTMLElement>(groups + ', ' + items).forEach((el) => {
      if (el.matches(items) && el.parentElement)
        register(el.parentElement, changed);
      else register(el, changed);
    });
  }
  const mutations = new MutationObserver((records) => {
    const changed = new Set<HTMLElement>();
    let removed = false;
    for (const record of records) {
      if (
        record.target instanceof Element &&
        record.target.closest('.art-video-player')
      )
        continue;
      if (record.removedNodes.length) removed = true;
      const parent = record.target as HTMLElement;
      if (tracked.has(parent)) changed.add(parent);
      record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) discover(node, changed);
      });
    }
    if (!changed.size && !removed) return;
    if (removed)
      for (const el of tracked)
        if (!root.contains(el)) {
          size.unobserve(el);
          tracked.delete(el);
        }
    measure(changed, true);
  });
  function reset() {
    mutations.disconnect();
    size.disconnect();
    tracked.clear();
    stop();
    if (!motionEnabled()) return;
    const initial = new Set<HTMLElement>();
    discover(root, initial);
    measure(initial, false);
    mutations.observe(root, { childList: true, subtree: true });
  }
  reset();
  const unsubscribe = subscribeMotion(reset);
  return () => {
    unsubscribe();
    mutations.disconnect();
    size.disconnect();
    stop();
  };
}
