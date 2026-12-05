/* Pointer-local light adapted from React Bits SpotlightCard.
 * Copyright (c) 2026 David Haz; react-bits-license.txt.
 * A single event-driven frame; no idle animation or page-wide canvas. */
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const selector='.button,.direction-arrow,.showreel-toggle,.globe-toggle,.menu-toggle,.dialog-close,.cinema-controls button,.header .login,.calendar-day.has-event,.club-tab,.club-panel,.permanent-cards article,.author-glass .author-copy,.author-glass .author-photo,.gift-glass .gift-layout';
  let frame=0,point=null,lit=null;
  function clear(){
    cancelAnimationFrame(frame);frame=0;point=null;
    if(lit){lit.style.removeProperty('--light-x');lit.style.removeProperty('--light-y');lit=null;}
  }
  document.addEventListener('pointermove',event=>{
    if(reduced.matches||!fine.matches||document.hidden||navigator.connection?.saveData||event.pointerType==='touch')return;
    const target=event.target instanceof Element?event.target.closest(selector):null;
    if(!target){clear();return;}
    if(target!==lit){clear();lit=target;}
    point={x:event.clientX,y:event.clientY};
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;if(!lit||!point)return;
      const rect=lit.getBoundingClientRect();
      lit.style.setProperty('--light-x',`${point.x-rect.left}px`);
      lit.style.setProperty('--light-y',`${point.y-rect.top}px`);
    });
  },{passive:true});
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget)clear();},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  reduced.addEventListener('change',clear);fine.addEventListener('change',clear);
  window.addEventListener('pagehide',clear);
})();
