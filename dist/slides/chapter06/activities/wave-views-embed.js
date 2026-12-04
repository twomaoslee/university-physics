/* Optional host adapter for the wave-views iframe in Reveal.js. */
(() => {
  'use strict';
  const selector = 'iframe[data-wave-views][src]';

  function frameOrigin(frame) {
    const url = new URL(frame.src, document.baseURI);
    if (url.pathname.split('/').at(-1) !== 'wave-views.html' ||
        url.searchParams.get('embed') !== '1') return null;
    if (location.protocol === 'file:' && url.protocol === 'file:') return 'null';
    return /^https?:$/.test(url.protocol) && url.origin === location.origin ? url.origin : null;
  }

  window.addEventListener('message', event => {
    const action = event.data?.type;
    if (!['csu-wave-views:focus', 'csu-wave-views:next', 'csu-wave-views:prev'].includes(action)) return;
    const slide = window.Reveal?.getCurrentSlide();
    const frame = Array.from(slide?.querySelectorAll(selector) ?? []).find(
      candidate => candidate.contentWindow === event.source
    );
    if (!frame || frameOrigin(frame) !== event.origin ||
        !frame.getClientRects().length || frame.closest('.fragment:not(.visible)') ||
        getComputedStyle(frame).visibility !== 'visible') return;
    slide.tabIndex = -1;
    slide.focus({ preventScroll: true });
    if (action === 'csu-wave-views:next') window.Reveal.next();
    if (action === 'csu-wave-views:prev') window.Reveal.prev();
  });

  function attachPause() {
    window.Reveal.on('slidechanged', ({ previousSlide }) => {
      for (const frame of previousSlide?.querySelectorAll(selector) ?? []) {
        const origin = frameOrigin(frame);
        if (origin === null) continue;
        frame.contentWindow?.postMessage({ type: 'csu-wave-views:pause' }, origin === 'null' ? '*' : origin);
      }
    });
  }

  if (window.Reveal?.on) attachPause();
  else document.addEventListener('DOMContentLoaded', () => {
    if (window.Reveal?.on) attachPause();
  }, { once: true });
})();
