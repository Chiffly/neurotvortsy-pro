/* A pointer-local rim highlight, with no idle animation or layout changes. */
(() => {
  'use strict';
  const cards = document.querySelectorAll('#pricing .plan');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, active = null, point = null;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0; point = null;
    if (active) {
      active.style.removeProperty('--plan-x');
      active.style.removeProperty('--plan-y');
      active = null;
    }
  }
  cards.forEach(card => {
    card.addEventListener('pointermove', event => {
      if (!fine.matches || reduced.matches || document.hidden || navigator.connection?.saveData || event.pointerType === 'touch') return;
      if (active !== card) { reset(); active = card; }
      point = {x: event.clientX, y: event.clientY};
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!active || !point) return;
        const bounds = active.getBoundingClientRect();
        active.style.setProperty('--plan-x', `${point.x - bounds.left}px`);
        active.style.setProperty('--plan-y', `${point.y - bounds.top}px`);
      });
    }, {passive: true});
    card.addEventListener('pointerleave', reset, {passive: true});
    card.addEventListener('pointercancel', reset, {passive: true});
  });
  fine.addEventListener('change', reset);
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  window.addEventListener('pagehide', reset);
})();
