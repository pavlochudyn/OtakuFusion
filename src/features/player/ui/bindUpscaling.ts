import { tStatic } from '@/i18n/t';
export function bindUpscaling(video: HTMLVideoElement, layer: HTMLElement) {
  const status = layer.querySelector<HTMLElement>('[data-upscale-note]');
  const compare = layer.querySelector<HTMLButtonElement>('[data-compare]');
  const container = video.parentElement;
  if (!status || !compare || !container) return () => {};
  const supported =
    !!navigator.gpu && typeof video.requestVideoFrameCallback === 'function';
  let active: AbortController | undefined;
  const report = (message: string) => {
    status.textContent = message;
    status.hidden = !message;
  };
  const divider = document.createElement('div');
  divider.className = 'way-compare';
  divider.dataset.original = tStatic('player.originalVideo');
  const handle = document.createElement('button');
  handle.type = 'button';
  handle.setAttribute('role', 'slider');
  handle.setAttribute('aria-label', tStatic('player.compare'));
  handle.setAttribute('aria-valuemin', '5');
  handle.setAttribute('aria-valuemax', '95');
  // A drawn icon: the text arrow sits below the middle in most fonts.
  handle.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18"/></svg>';
  divider.append(handle);
  let percent = 50;
  function move(value: number) {
    percent = Math.min(95, Math.max(5, Math.round(value)));
    handle.setAttribute('aria-valuenow', String(percent));
    container?.style.setProperty('--split-at', percent + '%');
  }
  handle.onpointerdown = (e) => {
    e.stopPropagation();
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove = (e) => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    const rect = divider.parentElement!.getBoundingClientRect();
    move(((e.clientX - rect.left) * 100) / rect.width);
  };
  handle.onclick = (e) => e.stopPropagation();
  handle.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      move(percent + (e.key === 'ArrowRight' ? 5 : -5));
    }
  };
  const split = (enabled: boolean) => {
    compare.setAttribute('aria-pressed', String(enabled));
    container.classList.toggle('way-split', enabled);
    if (enabled) {
      container.append(divider);
      move(50);
    } else {
      divider.remove();
      container.style.removeProperty('--split-at');
    }
  };
  const toggleSplit = () => split(!divider.isConnected);
  compare.addEventListener('click', toggleSplit);
  const stop = () => {
    split(false);
    compare.hidden = true;
    active?.abort();
    active = undefined;
    report('');
  };
  const start = () => {
    stop();
    if (document.hidden || video.readyState < 2) {
      size = '';
      return;
    }
    const run = new AbortController();
    active = run;
    report(tStatic('player.upscaleStarting'));
    const fail = (slow = false) => {
      if (run.signal.aborted) return;
      stop();
      const message = tStatic(
        slow ? 'player.upscaleSlow' : 'player.upscaleUnavailable'
      );
      report(message);
      blocked = true;
    };
    const timeout = setTimeout(() => fail(), 15000);
    run.signal.addEventListener('abort', () => clearTimeout(timeout), {
      once: true,
    });
    void import('./upscale')
      .then(({ upscale }) => {
        if (!run.signal.aborted)
          return upscale(
            video,
            run.signal,
            ({ width, height, level }) => {
              clearTimeout(timeout);
              divider.dataset.enhanced =
                'Anime4K ×' + Math.round(width / video.videoWidth);
              compare.hidden = false;
              report(
                video.videoHeight +
                  'p → ' +
                  width +
                  ' × ' +
                  height +
                  ' · Anime4K' +
                  (level === 2 ? ' · Max' : '')
              );
            },
            fail
          );
      })
      .catch(() => fail());
  };
  // Start only once per decoded resolution. A failed GPU must not retry on every play.
  let blocked = false;
  let size = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const reset = () => {
    clearTimeout(timer);
    size = '';
    stop();
  };
  const sync = () => {
    if (
      blocked ||
      document.hidden ||
      video.readyState < 2 ||
      !video.videoWidth ||
      !video.videoHeight
    )
      return;
    const next = video.videoWidth + 'x' + video.videoHeight;
    if (next === size) return;
    reset();
    size = next;
    if (!supported || video.videoWidth > 1920 || video.videoHeight > 1080) {
      report(tStatic('player.originalVideo') + ' · ' + video.videoHeight + 'p');
      return;
    }
    // Coalesce HLS resolution changes and let the first native frame paint first.
    timer = setTimeout(start, 250);
  };
  const events = ['loadeddata', 'playing', 'resize', 'canplay'];
  for (const event of events) video.addEventListener(event, sync);
  video.addEventListener('emptied', reset);
  document.addEventListener('visibilitychange', sync);
  sync();
  return () => {
    compare.removeEventListener('click', toggleSplit);
    for (const event of events) video.removeEventListener(event, sync);
    video.removeEventListener('emptied', reset);
    document.removeEventListener('visibilitychange', sync);
    reset();
  };
}
