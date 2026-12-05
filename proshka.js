/* Proshka hops between tabs and waves only in the helper card. */
(() => {
  'use strict';
  const section=document.querySelector('#inside');
  const wrap=section?.querySelector('.club-tabs-wrap');
  const perch=wrap?.querySelector('.proshka-perch');
  const tabs=wrap?.querySelector('.club-tabs');
  if(!perch||!tabs)return;
  const sprite=perch.querySelector('img');
  const card=section.querySelector('.proshka-card');
  const cardHand=card?.querySelector('.proshka-hand');
  const trigger=section.querySelector('.proshka-trigger');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const waves=new Map();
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
  function cancelWave(hand){
    waves.get(hand)?.cancel();waves.delete(hand);hand?.classList.remove('is-waving');
  }
  function wave(hand){
    cancelWave(hand);
    if(!hand?.animate||document.hidden)return;
    const frames=reduced.matches?[
      {opacity:1},{opacity:1,offset:.12},{opacity:1,offset:.85},{opacity:0}
    ]:[
      {opacity:1,transform:'rotate(-24deg)',offset:0},
      {opacity:1,transform:'rotate(-24deg)',offset:.08},
      {opacity:1,transform:'rotate(24deg)',offset:.24},
      {opacity:1,transform:'rotate(-20deg)',offset:.4},
      {opacity:1,transform:'rotate(22deg)',offset:.56},
      {opacity:1,transform:'rotate(-16deg)',offset:.72},
      {opacity:1,transform:'rotate(8deg)',offset:.88},
      {opacity:0,transform:'rotate(0deg)',offset:1}
    ];
    hand.classList.add('is-waving');
    const animation=hand.animate(frames,{duration:reduced.matches?650:1050,easing:'ease-in-out'});
    waves.set(hand,animation);
    animation.onfinish=()=>{
      if(waves.get(hand)!==animation)return;
      waves.delete(hand);hand.classList.remove('is-waving');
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
      else if(!entry.isIntersecting)cancelWave(cardHand);
    }
  },{threshold:0});
  visibility.observe(wrap);if(card)visibility.observe(card);
  trigger?.addEventListener('click',()=>wave(cardHand));
  const stop=()=>{cancelAnimationFrame(frame);frame=0;cancelWave(cardHand);place(false);};
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',()=>place(false));
  document.fonts?.ready.then(()=>place(false));
  place();
})();
