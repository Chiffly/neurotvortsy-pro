/* Proshka hops between tabs and gently sways only in the helper card. */
(() => {
  'use strict';
  const section=document.querySelector('#inside');
  const wrap=section?.querySelector('.club-tabs-wrap');
  const perch=wrap?.querySelector('.proshka-perch');
  const tabs=wrap?.querySelector('.club-tabs');
  if(!perch||!tabs)return;
  const sprite=perch.querySelector('img');
  const card=section.querySelector('.proshka-card');
  const cardSprite=card?.querySelector('.proshka-avatar img');
  const trigger=section.querySelector('.proshka-trigger');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let sway=null;
  let flight=null,squash=null,frame=0,visible=false,ready=false;
  const selected=()=>tabs.querySelector('[aria-selected="true"]');
  const position=(x,y)=>`translate3d(${x}px,${y}px,0)`;
  function place(animate=false){
    const tab=selected();if(!tab)return;
    const base=wrap.getBoundingClientRect(),target=tab.getBoundingClientRect(),current=perch.getBoundingClientRect();
    const end={x:target.left-base.left+(target.width-perch.offsetWidth)/2,y:target.top-base.top-perch.offsetHeight*.9};
    const start={x:current.left-base.left,y:current.top-base.top};
    flight?.cancel();squash?.cancel();flight=squash=null;
    perch.classList.remove('is-hopping');
    perch.style.transform=position(end.x,end.y);
    perch.classList.add('is-ready');
    if(animate&&ready&&visible&&!document.hidden&&!reduced.matches&&perch.animate){
      const dx=end.x-start.x,dy=end.y-start.y,distance=Math.hypot(dx,dy);
      const duration=Math.min(680,Math.max(420,380+distance*.45));
      const height=Math.min(48,26+distance*.06);
      const frames=[0,.18,.5,.82,1].map(t=>({
        offset:t,transform:position(start.x+dx*t,start.y+dy*t-Math.sin(Math.PI*t)*height)
      }));
      perch.classList.add('is-hopping');
      flight=perch.animate(frames,{duration,easing:'linear'});
      flight.onfinish=()=>perch.classList.remove('is-hopping');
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
  function cancelSway(){
    sway?.cancel();sway=null;cardSprite?.classList.remove('is-swaying');
  }
  function swayCard(){
    const start=cardSprite?getComputedStyle(cardSprite).transform:'none';
    cancelSway();
    if(!cardSprite?.animate||document.hidden||reduced.matches)return;
    cardSprite.classList.add('is-swaying');
    const animation=cardSprite.animate([
      {transform:start,offset:0},
      {transform:'rotate(-6deg)',offset:.2},
      {transform:'rotate(5deg)',offset:.43},
      {transform:'rotate(-3deg)',offset:.65},
      {transform:'rotate(1deg)',offset:.83},
      {transform:'rotate(0deg)',offset:1}
    ],{duration:850,easing:'ease-in-out'});
    sway=animation;
    animation.onfinish=()=>{
      if(sway!==animation)return;
      sway=null;cardSprite.classList.remove('is-swaying');
    };
  }
  function select(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{frame=0;place(true);});
  }
  new MutationObserver(select).observe(tabs,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
  new ResizeObserver(()=>place(false)).observe(wrap);
  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.target===wrap){visible=entry.isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0;place(false);}}
      else if(!entry.isIntersecting)cancelSway();
    }
  },{threshold:0});
  visibility.observe(wrap);if(card)visibility.observe(card);
  trigger?.addEventListener('click',swayCard);
  const stop=()=>{cancelAnimationFrame(frame);frame=0;cancelSway();place(false);};
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',()=>place(false));
  document.fonts?.ready.then(()=>place(false));
  place();
})();
