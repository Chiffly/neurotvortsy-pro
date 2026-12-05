/* A persistent 24-hour demo; keep the original first-visit time when migrating. */
(() => {
  'use strict';
  const box=document.querySelector('[data-gift-countdown]');
  if(!box)return;
  const key='neurotvortsy:demiurg:deadline:24h:v1';
  const duration=24*60*60*1000;
  const valid=value=>Number.isSafeInteger(value)&&value>0;
  let deadline,interval=0;
  try{
    deadline=Number(localStorage.getItem(key));
    if(!valid(deadline)){
      const previous=Number(localStorage.getItem('neurotvortsy:demiurg:deadline:v1'));
      deadline=valid(previous)?previous-48*60*60*1000:Date.now()+duration;
      localStorage.setItem(key,String(deadline));
    }
  }catch{return;} // No persistence available: do not show a restarting countdown.
  const hours=box.querySelector('[data-clock-hours]');
  const minutes=box.querySelector('[data-clock-minutes]');
  const seconds=box.querySelector('[data-clock-seconds]');
  const stop=()=>{clearInterval(interval);interval=0;};
  const pad=value=>String(value).padStart(2,'0');
  function render(){
    const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    box.dataset.deadline=String(deadline);
    box.dataset.remainingSeconds=String(remaining);
    box.hidden=remaining===0;
    if(!remaining){stop();return false;}
    hours.textContent=pad(Math.floor(remaining/3600));
    minutes.textContent=pad(Math.floor(remaining/60)%60);
    seconds.textContent=pad(remaining%60);
    return true;
  }
  function resume(){stop();if(render()&&!document.hidden)interval=setInterval(render,1000);}
  document.addEventListener('visibilitychange',()=>document.hidden?stop():resume());
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',resume);
  window.addEventListener('storage',event=>{
    const next=Number(event.newValue);
    if(event.key===key&&valid(next)&&next<deadline){deadline=next;resume();}
  });
  resume();
})();
