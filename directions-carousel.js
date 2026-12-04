/* Depth layout / circular distance adapted from React Bits DepthCarousel.
 * Copyright (c) 2026 David Haz. MIT + Commons Clause; react-bits-license.txt.
 * Vanilla JS adaptation: symmetric five-card layout, accessible selection,
 * existing work dialogs, active-only video and touch gestures.
 */
(() => {
  'use strict';
  const root = document.querySelector('.direction-carousel');
  if (!root) return;
  const stage = root.querySelector('.direction-stage');
  const cards = [...stage.querySelectorAll('.direction-card')];
  const prev = root.querySelector('.direction-prev');
  const next = root.querySelector('.direction-next');
  const picker = root.querySelector('select');
  const motion = root.querySelector('.direction-motion');
  const status = root.querySelector('.direction-position');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width:760px)');
  let active = 2;
  let inView = false;
  let manualPause = reduced.matches || Boolean(navigator.connection?.saveData);
  let drag = null;
  let suppressClickUntil = 0;
  const count = cards.length;
  const wrap = value => ((value % count) + count) % count;
  function distance(index) {
    let d = wrap(index - active);
    if (d > count / 2) d -= count;
    return d;
  }
  function media() {
    const dialogOpen = Boolean(document.querySelector('dialog[open]'));
    cards.forEach((card, index) => {
      const video = card.querySelector('video');
      if (!video) return;
      const shouldPlay = index === active && inView && !document.hidden && !manualPause && !dialogOpen;
      if (shouldPlay) {
        if (!video.src) video.src = video.dataset.previewSrc;
        video.muted = true;
        video.play().catch(() => { if (index === active) motion.textContent = 'Смотреть превью'; });
      } else video.pause();
    });
    const video = cards[active].querySelector('video');
    motion.hidden = !video || video.dataset.failed === 'true';
    motion.textContent = manualPause ? 'Смотреть превью' : 'Пауза превью';
  }
  function layout() {
    const width = cards[0].getBoundingClientRect().width || 340;
    // Computed width avoids reading the transformed (scaled) card bounds.
    const w = parseFloat(getComputedStyle(cards[0]).width) || width;
    cards.forEach((card, i) => {
      const d = distance(i), a = Math.abs(d), sign = Math.sign(d);
      const shown = a <= 2;
      const offset = small.matches ? [0,.82,1.52,2][Math.min(a,3)] : [0,.73,1.30,1.8][Math.min(a,3)];
      const scale = [1,.82,.64,.48][Math.min(a,3)];
      const tilt = sign * (a === 1 ? -11 : a === 2 ? -17 : 0);
      card.style.transform = `translate(-50%,-50%) translateX(${sign*offset*w}px) translateY(${a*7}px) rotateY(${tilt}deg) scale(${scale})`;
      card.style.opacity = shown ? '1' : '0';
      card.style.filter = `brightness(${a===0?1:a===1?.83:.67})`;
      card.style.zIndex = String(10-a);
      card.style.pointerEvents = shown ? 'auto' : 'none';
      card.toggleAttribute('data-active', d===0);
      card.tabIndex = d===0 ? 0 : -1;
      card.setAttribute('aria-hidden', String(!shown));
      if (d===0) card.setAttribute('aria-current','true'); else card.removeAttribute('aria-current');
    });
    picker.value = String(active);
    status.textContent = `${active+1} / ${count} · ${cards[active].dataset.title}`;
  }
  function select(index, focusCard = false) {
    const previous = cards[active];
    active = wrap(index);
    layout();
    media();
    if (focusCard || document.activeElement === previous) cards[active].focus({preventScroll:true});
  }
  prev.addEventListener('click', () => select(active-1));
  next.addEventListener('click', () => select(active+1));
  picker.addEventListener('change', () => select(Number(picker.value)));
  motion.addEventListener('click', () => {
    const video = cards[active].querySelector('video');
    manualPause = video ? !video.paused : !manualPause;
    media();
  });
  // Capture before the existing data-direction handler: side card moves to
  // centre; only the centre opens the existing work/lesson dialog.
  stage.addEventListener('click', event => {
    const card = event.target.closest('.direction-card');
    if (!card) return;
    const i = cards.indexOf(card);
    if (Date.now() < suppressClickUntil || i !== active) {
      event.preventDefault(); event.stopPropagation();
      if (Date.now() >= suppressClickUntil) select(i, true);
    }
  }, true);
  stage.addEventListener('keydown', event => {
    const step = event.key==='ArrowRight' ? 1 : event.key==='ArrowLeft' ? -1 : 0;
    if (step) { event.preventDefault(); select(active+step,true); }
    if (event.key==='Home') { event.preventDefault(); select(0,true); }
    if (event.key==='End') { event.preventDefault(); select(count-1,true); }
  });
  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX-drag.x, dy = event.clientY-drag.y;
    if (Math.abs(dy)>18 && Math.abs(dy)>Math.abs(dx) && !drag.moved) { drag=null; return; }
    if (Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.2) {
      drag.moved = true;
      root.classList.add('is-dragging');
      stage.setPointerCapture(event.pointerId);
    }
  });
  function endDrag(event) {
    if (!drag || event.pointerId!==drag.id) return;
    const dx=event.clientX-drag.x;
    if (drag.moved) {
      suppressClickUntil=Date.now()+400;
      if (event.type==='pointerup' && Math.abs(dx)>40) select(active+(dx<0?1:-1));
    }
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    drag=null; root.classList.remove('is-dragging');
  }
  stage.addEventListener('pointerup',endDrag);
  stage.addEventListener('pointercancel',endDrag);
  stage.addEventListener('dragstart',event=>event.preventDefault());
  document.addEventListener('pointerup',event=>{if(drag && !drag.moved)drag=null;});
  new ResizeObserver(layout).observe(stage);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;media();},{threshold:.2}).observe(stage);
  document.addEventListener('visibilitychange',media);
  document.querySelectorAll('dialog').forEach(dialog=>new MutationObserver(media).observe(dialog,{attributes:true,attributeFilter:['open']}));
  reduced.addEventListener('change',()=>{manualPause=reduced.matches;layout();media();});
  small.addEventListener('change',layout);
  window.addEventListener('pagehide',()=>cards.forEach(c=>c.querySelector('video')?.pause()));
  window.addEventListener('pageshow',media);
  cards.forEach(card=>{
    const video=card.querySelector('video');
    if(video)video.addEventListener('error',()=>{video.dataset.failed='true';if(card===cards[active])motion.hidden=true;});
  });
  root.classList.add('is-ready');
  root.querySelectorAll('.direction-arrow,.direction-toolbar,.direction-hint').forEach(el=>el.hidden=false);
  layout();media();
})();
