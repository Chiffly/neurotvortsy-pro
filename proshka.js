/* Proshka is a decorative tab companion; native tab and panel semantics stay in app.js. */
(() => {
  'use strict';
  const section=document.querySelector('#inside');
  const wrap=section?.querySelector('.club-tabs-wrap');
  const perch=wrap?.querySelector('.proshka-perch');
  const tabs=wrap?.querySelector('.club-tabs');
  if(!perch||!tabs)return;
  const sprite=perch.querySelector('img');
  const cardSprite=section.querySelector('.proshka-avatar img');
  const trigger=section.querySelector('.proshka-trigger');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let flight=null,squash=null,cardHop=null,frame=0,visible=false,ready=false;
  const selected=()=>tabs.querySelector('[aria-selected="true"]');
  const position=(x,y)=>`translate3d(${x}px,${y}px,0)`;
  function land(animate=false){
    const tab=selected();if(!tab)return;
    const base=wrap.getBoundingClientRect(),target=tab.getBoundingClientRect(),current=perch.getBoundingClientRect();
    const size=perch.offsetHeight;
    const end={x:target.left-base.left+(target.width-perch.offsetWidth)/2,y:target.top-base.top-size+size*.02};
    const start={x:current.left-base.left,y:current.top-base.top};
    flight?.cancel();squash?.cancel();flight=squash=null;
    perch.style.transform=position(end.x,end.y);
    perch.classList.add('is-ready');
    if(animate&&ready&&visible&&!document.hidden&&!reduced.matches&&perch.animate){
      const dx=end.x-start.x,dy=end.y-start.y,distance=Math.hypot(dx,dy);
      const duration=Math.min(680,Math.max(420,380+distance*.45));
      const height=Math.min(48,26+distance*.06);
      const frames=[0,.18,.5,.82,1].map(t=>({
        offset:t,transform:position(start.x+dx*t,start.y+dy*t-Math.sin(Math.PI*t)*height)
      }));
      flight=perch.animate(frames,{duration,easing:'linear'});
      squash=sprite.animate([
        {offset:0,transform:'scale(1.09,.9)'},
        {offset:.2,transform:'scale(.94,1.05)'},
        {offset:.55,transform:`rotate(${Math.sign(dx)*8}deg)`},
        {offset:.87,transform:'scale(1.07,.93)'},
        {offset:1,transform:'none'}
      ],{duration,easing:'cubic-bezier(.16,1,.3,1)'});
    }
    ready=true;
  }
  function scheduleHop(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{frame=0;land(true);});
  }
  new MutationObserver(scheduleHop).observe(tabs,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
  new ResizeObserver(()=>land(false)).observe(wrap);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible){cancelAnimationFrame(frame);frame=0;land(false);cardHop?.cancel();}
  },{threshold:0}).observe(wrap);
  trigger?.addEventListener('click',()=>{
    cardHop?.cancel();
    if(reduced.matches||!cardSprite?.animate)return;
    cardHop=cardSprite.animate([
      {offset:0,transform:'translateY(0) scale(1,1)'},
      {offset:.14,transform:'translateY(2px) scale(1.12,.88)'},
      {offset:.46,transform:'translateY(-28px) rotate(-8deg) scale(.96,1.05)'},
      {offset:.78,transform:'translateY(0) scale(1.08,.93)'},
      {offset:1,transform:'none'}
    ],{duration:560,easing:'cubic-bezier(.16,1,.3,1)'});
  });
  const stop=()=>{cancelAnimationFrame(frame);frame=0;cardHop?.cancel();land(false);};
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',()=>land(false));
  document.fonts?.ready.then(()=>land(false));
  land(false);
})();
