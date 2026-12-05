/* Fixed hit areas, independent of the animated paper's painted bounds.
 * One decision per pointer position; no hover-driven transform feedback. */
(() => {
  'use strict';
  const art = document.querySelector('.demiurg-art');
  if (!art) return;
  const papers = [...art.querySelectorAll('.demiurg-paper')];
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  function select(next) {
    if (active === next) return;
    active?.removeAttribute('data-paper-active');
    active = next;
    active?.setAttribute('data-paper-active', '');
  }
  art.addEventListener('pointermove', event => {
    if (!fine.matches || reduced.matches || event.pointerType === 'touch') return;
    const hits = papers.map(paper => ({paper, rect: paper.getBoundingClientRect()}))
      .filter(({rect}) => event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom);
    // Keep the current paper in overlapping hit areas, so adjacent edges cannot chatter.
    if (hits.some(hit => hit.paper === active)) return;
    hits.sort((a, b) => Math.abs(event.clientX - (a.rect.left + a.rect.width / 2)) - Math.abs(event.clientX - (b.rect.left + b.rect.width / 2)));
    select(hits[0]?.paper || null);
  }, {passive: true});
  art.addEventListener('pointerleave', () => select(null));
  art.addEventListener('pointercancel', () => select(null));
  fine.addEventListener('change', () => select(null));
  reduced.addEventListener('change', () => select(null));
  document.addEventListener('visibilitychange', () => { if (document.hidden) select(null); });
  window.addEventListener('pagehide', () => select(null));
})();
