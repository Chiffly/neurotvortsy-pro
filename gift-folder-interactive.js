/* Pointer-driven perspective, only while interacting; leaves the 72h timer alone. */
(() => {
  const art=document.querySelector('.demiurg-art'),scene=art?.querySelector('.demiurg-scene');
  if(!scene)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
  let frame=0,point=null;
  function reset(){cancelAnimationFrame(frame);frame=0;point=null;scene.style.removeProperty('--folder-x');scene.style.removeProperty('--folder-y');}
  art.addEventListener('pointermove',event=>{
    if(reduced.matches||!fine.matches||event.pointerType==='touch')return;
    point={x:event.clientX,y:event.clientY};
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;if(!point)return;
      const rect=art.getBoundingClientRect();
      const x=Math.max(-1,Math.min(1,(point.x-rect.left)/rect.width*2-1));
      const y=Math.max(-1,Math.min(1,(point.y-rect.top)/rect.height*2-1));
      scene.style.setProperty('--folder-x',`${6-y*10}deg`);
      scene.style.setProperty('--folder-y',`${-9+x*15}deg`);
    });
  });
  art.addEventListener('pointerleave',reset);art.addEventListener('pointercancel',reset);
  reduced.addEventListener('change',reset);fine.addEventListener('change',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  window.addEventListener('pagehide',reset);
})();
