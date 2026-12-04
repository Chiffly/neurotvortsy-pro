/* Pointer-local spotlight idea adapted from React Bits SpotlightCard.
 * Copyright (c) 2026 David Haz. MIT + Commons Clause: react-bits-license.txt.
 * Section-local, bounded 2D light trail; no page capture or WebGL dependency. */
(() => {
  'use strict';
  const section = document.querySelector('.schedule-glass');
  if (!section) return;
  const canvas = section.querySelector('.schedule-trail');
  const context = canvas?.getContext('2d');
  if (!context) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let visible = false, raf = 0, lastFrame = 0, lastPoint = 0;
  let points = [], lit = null, scale = 1;
  const enabled = () => visible && !document.hidden && !reduced.matches && pointer.matches && !navigator.connection?.saveData;
  function clearLight() {
    lit?.removeAttribute('data-glass-lit');
    lit = null;
  }
  function stop() {
    cancelAnimationFrame(raf); raf = 0; points = [];
    context.clearRect(0, 0, canvas.width, canvas.height);
    clearLight();
  }
  function resize() {
    const rect = section.getBoundingClientRect();
    scale = Math.min(.7, 900 / rect.width, 1500 / rect.height);
    canvas.width = Math.max(1, Math.round(rect.width * scale));
    canvas.height = Math.max(1, Math.round(rect.height * scale));
    stop();
  }
  function draw(now) {
    raf = 0;
    if (!enabled()) { stop(); return; }
    if (now - lastFrame < 32) { raf = requestAnimationFrame(draw); return; }
    lastFrame = now;
    context.clearRect(0, 0, canvas.width, canvas.height);
    points = points.filter(p => now - p.time < 1700);
    context.globalCompositeOperation = 'lighter';
    for (const p of points) {
      const age = (now - p.time) / 1700;
      const radius = (135 + age * 75) * scale;
      const alpha = .12 * (1 - age) ** 1.8;
      const g = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
      g.addColorStop(0, `rgba(59,127,255,${alpha})`);
      g.addColorStop(.4, `rgba(31,83,238,${alpha * .7})`);
      g.addColorStop(1, 'rgba(20,50,180,0)');
      context.fillStyle = g;
      context.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2);
    }
    if (points.length) raf = requestAnimationFrame(draw);
  }
  section.addEventListener('pointermove', event => {
    if (!enabled() || event.pointerType === 'touch') return;
    const now = performance.now();
    const card = event.target.closest('.event,.calendar');
    if (card !== lit) { clearLight(); lit = card; lit?.setAttribute('data-glass-lit', ''); }
    if (lit) {
      const rect = lit.getBoundingClientRect();
      lit.style.setProperty('--glass-x', `${event.clientX - rect.left}px`);
      lit.style.setProperty('--glass-y', `${event.clientY - rect.top}px`);
    }
    if (now - lastPoint < 45) return;
    lastPoint = now;
    const rect = section.getBoundingClientRect();
    points.push({x:(event.clientX - rect.left)*scale,y:(event.clientY - rect.top)*scale,time:now});
    if (points.length > 22) points.shift();
    if (!raf) raf = requestAnimationFrame(draw);
  }, {passive:true});
  section.addEventListener('pointerleave', clearLight);
  new ResizeObserver(resize).observe(section);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (!visible) stop(); }, {threshold:0}).observe(section);
  reduced.addEventListener('change', stop);
  pointer.addEventListener('change', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  resize();
})();
