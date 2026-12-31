import { motionEnabled, subscribeMotion } from './motionPreference';

const cards = '.av-tile, .av-news, .way-resume';
const timing = { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
const STEP = 45;

/**
 * Cards below the fold wait hidden and rise in when they are scrolled to.
 * Cards already on screen are left to the CSS entrance in reveal.scss.
 */
export function revealOnScroll(root: HTMLElement) {
  const waiting = new Set<HTMLElement>();
  const running = new Set<Animation>();

  const seen = new IntersectionObserver((entries) => {
    let step = 0;
    for (const { isIntersecting, target } of entries) {
      const card = target as HTMLElement;
      if (!isIntersecting) {
        // Only cards that start out of view need to wait.
        if (!waiting.has(card)) {
          waiting.add(card);
          card.dataset.wait = '';
        }
        continue;
      }
      seen.unobserve(card);
      if (!waiting.delete(card)) continue;
      delete card.dataset.wait;
      // `translate` leaves `transform` free for the reflow animation.
      const animation = card.animate(
        [
          { opacity: 0, translate: '0 18px' },
          { opacity: 1, translate: '0 0' },
        ],
        { ...timing, delay: Math.min(step++, 5) * STEP, fill: 'backwards' }
      );
      running.add(animation);
      animation.onfinish = () => running.delete(animation);
    }
  });

  function watch(node: HTMLElement) {
    if (node.closest('.profile-shell')) return;
    if (node.matches(cards)) seen.observe(node);
    else
      node.querySelectorAll(cards).forEach((card) => {
        if (!card.closest('.profile-shell')) seen.observe(card);
      });
  }
  const added = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) watch(node);
      });
      record.removedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement) || node.isConnected) return;
        for (const card of [
          node,
          ...node.querySelectorAll<HTMLElement>(cards),
        ]) {
          seen.unobserve(card);
          waiting.delete(card);
        }
      });
    }
  });
  function stop() {
    added.disconnect();
    seen.disconnect();
    running.forEach((animation) => animation.cancel());
    running.clear();
    waiting.forEach((card) => delete card.dataset.wait);
    waiting.clear();
  }
  function reset() {
    stop();
    if (!motionEnabled()) return;
    watch(root);
    added.observe(root, { childList: true, subtree: true });
  }
  reset();
  const unsubscribe = subscribeMotion(reset);
  return () => {
    unsubscribe();
    stop();
  };
}
