/* Keep slide links issued before the source-page merges working. */
(() => {
  'use strict';

  const aliases = {
    "l08-p011-paths": "l08-p011",
    "l08-p011-original1": "l08-p011",
    "l08-p015-original1": "l08-p015",
    "l08-p124-2": "l08-p124-1",
    "l08-p125-1": "l08-p124-1",
    "l08-p125-3": "l08-p125-2",
    "l08-p160-2": "l08-p160-1",
    "l08-p170-2": "l08-p170-1",
    "l08-p174-2": "l08-p174-1",
    "l08-p154-2": "l08-p154-1",
    "l08-p154-3": "l08-p154-1",
    "l08-p181-2": "l08-p181-1",
    "l08-p186-2": "l08-p186-1",
    "l08-p186-3": "l08-p186-1",
    "l08-p196-geometry": "l08-p196-1",
    "l08-p218-2": "l08-p218-1",
    "l08-p224-2": "l08-p224-1",
    "l08-p042-original1": "l08-p042",
    "l08-p049-2": "l08-p049-1",
    "l08-p061-original1": "l08-p061",
    "l08-p062-original1": "l08-p062",
    "l08-p086-original1": "l08-p086",
    "l08-p093-2": "l08-p093-1",
    "l08-p093-conditions": "l08-p093-1",
    "l08-p095-conditions": "l08-p095",
    "l08-p159-2": "l08-p159-1",
    "l08-p165-original1": "l08-p165",
    "l08-p166-original1": "l08-p166",
    "l08-p178-original1": "l08-p178",
    "l08-p179-2": "l08-p179-1",
    "l08-p179-3": "l08-p179-1",
    "l08-p207-fig2": "l08-p207",
    "l08-p216-original1": "l08-p216",
    "l08-p221-original1": "l08-p221",
    "l08-p231-original1": "l08-p231",
    "l08-p233-2": "l08-p233-1",
    "l08-p234-answer": "l08-p234"
  };

  function resolve(hash) {
    const match = /^#\/?([a-z0-9-]+)(?:\/\d+)?$/.exec(hash);
    if (!match || !Object.hasOwn(aliases, match[1])) return null;

    const target = aliases[match[1]];
    history.replaceState(history.state, '', '#/' + target);
    return target;
  }

  // Run before Reveal initializes or registers its own hashchange listener.
  resolve(location.hash);
  window.addEventListener('hashchange', event => {
    const target = resolve(new URL(event.newURL).hash);
    if (!target || !window.Reveal?.isReady()) return;

    const slide = document.getElementById(target);
    if (!slide) return;
    const { h, v } = Reveal.getIndices(slide);
    Reveal.slide(h, v, -1);
  });
})();
