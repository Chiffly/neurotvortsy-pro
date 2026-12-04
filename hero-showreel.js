(() => {
  'use strict';
  const hero = document.querySelector('.hero-showreel');
  if (!hero) return;
  const video = hero.querySelector('video');
  const canvas = hero.querySelector('canvas');
  const ctx = canvas.getContext('2d', {alpha:false});
  const button = hero.querySelector('.showreel-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = navigator.connection?.saveData;
  let userPaused = reduced.matches || Boolean(saveData);
  let visible = true;
  let timer = 0;
  let failed = false;
  let painted = false;

  function draw(source, immediate = false) {
    if (!ctx) return;
    try {
      ctx.globalAlpha = immediate || !painted ? 1 : .45;
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      painted = true;
    } catch { /* The poster remains available while a frame is loading. */ }
  }
  const poster = new Image();
  poster.onload = () => { if (!painted) draw(poster, true); };
  poster.src = video.poster;

  function paint() {
    clearTimeout(timer);
    if (video.paused || document.hidden || !visible || reduced.matches || failed) return;
    if (video.readyState >= 2) draw(video);
    timer = setTimeout(paint, 125);
  }
  function sync() {
    const paused = video.paused;
    button.querySelector('span').textContent = paused ? 'Смотреть' : 'Пауза';
    button.setAttribute('aria-label', paused ? 'Воспроизвести видео' : 'Приостановить видео');
    button.querySelector('[data-pause-icon]').toggleAttribute('hidden', paused);
    button.querySelector('[data-play-icon]').toggleAttribute('hidden', !paused);
    if (paused) clearTimeout(timer); else paint();
  }
  function reconcile() {
    if (failed || userPaused || !visible || document.hidden) { video.pause(); return; }
    video.play().catch(() => { sync(); });
  }
  button.addEventListener('click', () => {
    userPaused = !video.paused;
    reconcile();
  });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  video.addEventListener('loadeddata', () => {
    if (!reduced.matches) draw(video, true);
    reconcile();
  });
  function showError() {
    failed = true;
    video.pause();
    button.hidden = true;
    hero.querySelector('.showreel-error').hidden = false;
  }
  video.addEventListener('error', showError);
  video.querySelector('source').addEventListener('error', showError);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    reconcile();
  }, {threshold:.1}).observe(video);
  document.addEventListener('visibilitychange', reconcile);
  reduced.addEventListener('change', () => {
    userPaused = reduced.matches || Boolean(saveData);
    if (reduced.matches && poster.complete) draw(poster, true);
    reconcile();
  });
  window.addEventListener('pagehide', () => { video.pause(); clearTimeout(timer); });
  window.addEventListener('pageshow', reconcile);
  video.muted = true;
  video.controls = false;
  button.hidden = false;
  if (userPaused) video.pause();
  sync();
  reconcile();
})();
