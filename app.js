(() => {
  'use strict';
  const data=window.CLUB_DATA;
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const menu=$('.menu-toggle'),mobile=$('#mobile-menu');
  function closeMenu(){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Открыть меню');mobile.hidden=true;}
  menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');mobile.hidden=!open;});
  $$('a',mobile).forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
  window.matchMedia('(min-width: 981px)').addEventListener('change',e=>{if(e.matches)closeMenu();});
  document.addEventListener('click',e=>{if(!e.target.closest('.header'))closeMenu();});

  const dialog=$('#media-dialog'),stage=$('#dialog-media'),title=$('#dialog-title'),desc=$('#dialog-description'),lesson=$('#dialog-lesson');
  let returnFocus;
  function showDialog(el){returnFocus=document.activeElement;el.showModal();document.documentElement.classList.add('no-scroll');$('.dialog-close',el).focus();}
  $$('dialog').forEach(el=>{
    $('.dialog-close',el).addEventListener('click',()=>el.close());
    el.addEventListener('click',e=>{if(e.target!==el)return;const b=el.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close();});
    el.addEventListener('close',()=>{if(el===dialog){$$('video,audio',el).forEach(v=>{v.pause();v.removeAttribute('src');v.load();});stage.replaceChildren();}document.documentElement.classList.remove('no-scroll');returnFocus?.focus();});
  });
  function empty(label){const box=document.createElement('div');box.className='media-placeholder';const text=document.createElement('span');text.textContent=label;const small=document.createElement('small');small.textContent='Скоро покажем здесь';box.append(text,small);return box;}
  function renderWork(w){
    stage.replaceChildren();
    if(!w){stage.append(empty('Работа для этого направления'));return;}
    let node;
    if(w.type==='video'||w.type==='audio'){
      node=document.createElement(w.type);node.src=w.src;node.controls=true;node.preload='metadata';node.playsInline=true;
      if(w.poster)node.poster=w.poster;
      node.addEventListener('error',()=>{stage.replaceChildren(empty('Не удалось загрузить файл'));const retry=document.createElement('a');retry.className='button';retry.href=w.src;retry.target='_blank';retry.rel='noopener noreferrer';retry.textContent='Открыть файл отдельно';stage.append(retry);},{once:true});
    }else{node=document.createElement('img');node.src=w.src;node.alt=w.alt||w.title||'Работа участника клуба';node.addEventListener('error',()=>stage.replaceChildren(empty('Изображение временно недоступно')),{once:true});}
    stage.append(node);
  }
  $$('[data-work]').forEach(button=>button.addEventListener('click',()=>{
    const w=data.works.find(w=>w.id===button.dataset.work);if(!w)return;
    title.textContent=w.author||'Работа участника клуба';desc.textContent='';lesson.replaceChildren();renderWork(w);showDialog(dialog);
  }));
  $$('[data-direction]').forEach(button=>button.addEventListener('click',()=>{
    const d=data.directions.find(d=>d.id===button.dataset.direction);const w=data.works.find(w=>w.id===d.workId);
    title.textContent=d.title;desc.textContent=d.description;renderWork(w);lesson.replaceChildren();
    if(d.lesson?.url){const a=document.createElement('a');a.className='button';a.href=d.lesson.url;a.textContent=d.lesson.title||'Перейти к уроку';lesson.append(a);}
    else {const p=document.createElement('p');p.className='lesson-note';p.textContent='Подходящий урок появится здесь вместе с подборкой материалов.';lesson.append(p);}
    showDialog(dialog);
  }));

  const tabButtons=$$('[role=tab]');
  function activateTab(button,focus=false){tabButtons.forEach(b=>{const active=b===button;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;document.getElementById(b.getAttribute('aria-controls')).hidden=!active;});if(focus)button.focus();}
  tabButtons.forEach((b,i)=>{
    b.addEventListener('click',()=>activateTab(b));
    b.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(i+1)%tabButtons.length;if(e.key==='ArrowLeft')next=(i-1+tabButtons.length)%tabButtons.length;if(e.key==='Home')next=0;if(e.key==='End')next=tabButtons.length-1;if(next!==undefined){e.preventDefault();activateTab(tabButtons[next],true);}});
  });
  const events=$$('.event');
  function markDay(day){$$('[data-day]').forEach(b=>{const active=b.dataset.day===String(day);b.classList.toggle('is-selected',active);b.setAttribute('aria-pressed',String(active));});}
  $$('[data-day]').forEach(b=>b.addEventListener('click',()=>{events.forEach(e=>{e.open=e.id===`event-${b.dataset.day}`;});markDay(b.dataset.day);const event=document.getElementById(`event-${b.dataset.day}`);if(window.innerWidth<761)event.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});}));
  events.forEach(event=>event.addEventListener('toggle',()=>{if(event.open){events.forEach(other=>{if(other!==event)other.open=false;});markDay(event.id.replace('event-',''));}}));
  $$('[data-plan]').forEach(b=>b.addEventListener('click',()=>{const p=data.plans.find(p=>p.months===Number(b.dataset.plan));$('#plan-title').textContent=`Участие на ${p.title}`;$('#plan-price').textContent=`${p.price} ₽`;
    sessionStorage.setItem('neurotvortsy-selected-plan',String(p.months));showDialog($('#plan-dialog'));}));

  const heroVideo=$('#hero-video');
  if(heroVideo){
    const pause=$('[data-hero-pause]'),sound=$('[data-hero-sound]');
    let userPaused=reduced.matches, inView=true, clipIndex=0;
    if(reduced.matches){heroVideo.removeAttribute('autoplay');heroVideo.pause();}
    const sync=()=>{pause.textContent=heroVideo.paused?'Воспроизвести':'Пауза';pause.setAttribute('aria-label',heroVideo.paused?'Воспроизвести видео':'Приостановить видео');};
    const canPlay=()=>inView&&!document.hidden&&!$('#community-dialog')?.open&&!userPaused;
    const resume=()=>{if(canPlay())heroVideo.play().catch(sync);else heroVideo.pause();};
    pause.addEventListener('click',()=>{userPaused=!heroVideo.paused;resume();});
    sound.addEventListener('click',()=>{heroVideo.muted=!heroVideo.muted;sound.setAttribute('aria-pressed',String(!heroVideo.muted));sound.lastChild.textContent=heroVideo.muted?' Включить звук':' Выключить звук';});
    function selectClip(index,play=false){
      clipIndex=index;const w=data.heroVideos[index];if(!w)return;
      heroVideo.poster=w.poster;heroVideo.src=w.src;heroVideo.setAttribute('aria-label',w.alt||w.title);
      $$('[data-hero-clip]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.heroClip===w.id)));
      if(play)userPaused=false;resume();
    }
    $$('[data-hero-clip]').forEach(b=>b.addEventListener('click',()=>selectClip(data.heroVideos.findIndex(w=>w.id===b.dataset.heroClip),true)));
    heroVideo.addEventListener('ended',()=>selectClip((clipIndex+1)%data.heroVideos.length));
    heroVideo.addEventListener('error',()=>{pause.textContent='Повторить видео';});
    heroVideo.addEventListener('play',sync);heroVideo.addEventListener('pause',sync);sync();
    const videoObserver=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;resume();},{threshold:.1});videoObserver.observe(heroVideo);
    document.addEventListener('visibilitychange',resume);
    $('#community-dialog')?.addEventListener('close',resume);
    reduced.addEventListener('change',e=>{if(e.matches){userPaused=true;resume();}});
  }
  $$('[data-community-open]').forEach(b=>b.addEventListener('click',()=>{
    heroVideo?.pause();showDialog($('#community-dialog'));document.dispatchEvent(new Event('globe:assemble'));
  }));
  $('[data-globe-continue]')?.addEventListener('click',()=>{
    $('#community-dialog').close();$('#works').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  });
  $$('img').forEach(img=>img.addEventListener('error',()=>{const p=empty('Изображение временно недоступно');p.style.height='100%';img.replaceWith(p);},{once:true}));

  initGlobe();
  async function initGlobe(){
    const canvas=$('#globe'),ctx=canvas.getContext('2d');if(!ctx)return;
    const toggle=$('.globe-toggle');let paused=reduced.matches,visible=false,rotation=.35,last=0,frame=0,drag=null,coast=[];
    const rad=Math.PI/180;
    try{
      const response=await fetch(data.worldUrl);if(!response.ok)throw Error('map');const world=await response.json();
      const features=world.type==='FeatureCollection'?world.features:[world];
      features.forEach(f=>{const g=f.geometry||f;const polygons=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];polygons.forEach(poly=>poly.forEach(ring=>coast.push(ring.filter((_,i)=>i%1===0).map(([lon,lat])=>{const a=lat*rad,b=lon*rad;return [Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];}))));});
    }catch{canvas.setAttribute('aria-label','Схематический глобус; карта временно недоступна');}
    function project(point){const [x,y,z]=point,c=Math.cos(rotation),s=Math.sin(rotation);const X=x*c+z*s,Z=z*c-x*s;const tilt=-.15;return [350+X*275,350-(y*Math.cos(tilt)-Z*Math.sin(tilt))*275,Z*Math.cos(tilt)+y*Math.sin(tilt)];}
    function geo(lon,lat){const a=lat*rad,b=lon*rad;return [Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];}
    function line(points,color,width=1){ctx.beginPath();let drawing=false;for(const p of points){const [x,y,z]=project(p);if(z<0){drawing=false;continue;}if(!drawing){ctx.moveTo(x,y);drawing=true;}else ctx.lineTo(x,y);}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
    function draw(){
      ctx.clearRect(0,0,700,700);
      const bg=ctx.createRadialGradient(270,250,10,350,350,280);bg.addColorStop(0,'#142d74');bg.addColorStop(1,'#080d1e');ctx.fillStyle=bg;ctx.beginPath();ctx.arc(350,350,275,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#3956a0';ctx.lineWidth=1;ctx.stroke();
      for(let lat=-60;lat<=60;lat+=30)line(Array.from({length:121},(_,i)=>geo(-180+i*3,lat)),'#2c4271',.7);
      for(let lon=-180;lon<180;lon+=30)line(Array.from({length:61},(_,i)=>geo(lon,-90+i*3)),'#2c4271',.7);
      coast.forEach(r=>line(r,'#91b0ff',1.2));
      ctx.save();ctx.translate(350,350);ctx.rotate(-.35);ctx.beginPath();ctx.ellipse(0,0,330,110,0,0,Math.PI*2);ctx.strokeStyle='#516ec266';ctx.lineWidth=1;ctx.stroke();ctx.restore();
    }
    function tick(time){if(visible&&!paused&&!document.hidden&&!drag){if(last)rotation+=(Math.min(time-last,45))*.000065;draw();}last=time;frame=requestAnimationFrame(tick);}
    function sync(){toggle.textContent=paused?'Вращать глобус':'Приостановить вращение';toggle.setAttribute('aria-pressed',String(paused));}
    toggle.addEventListener('click',()=>{paused=!paused;sync();draw();});sync();draw();
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)draw();},{threshold:.05}).observe(canvas);
    canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,rotation};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(!drag)return;rotation=drag.rotation+(e.clientX-drag.x)*.006;draw();});
    canvas.addEventListener('pointerup',()=>{drag=null;});canvas.addEventListener('pointercancel',()=>{drag=null;});
    canvas.tabIndex=0;canvas.setAttribute('aria-label','Глобус с картой мира. Вращайте стрелками влево и вправо или перетаскиванием.');
    canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotation+=e.key==='ArrowLeft'?-.15:.15;draw();}});
    reduced.addEventListener('change',e=>{if(e.matches){paused=true;sync();draw();}});
    frame=requestAnimationFrame(tick);window.addEventListener('pagehide',()=>cancelAnimationFrame(frame),{once:true});
  }
})();
