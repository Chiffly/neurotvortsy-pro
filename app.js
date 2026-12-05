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

  const inlineVideos=$$('.inline-work-video');
  const visibleVideos=new Set();
  function syncInlineVideos(){
    inlineVideos.forEach(video=>{
      if(visibleVideos.has(video) && !document.hidden && !reduced.matches && !navigator.connection?.saveData){
        if(!video.src)video.src=video.dataset.inlineSrc;
        video.muted=true;
        video.play().catch(()=>{});
      }else video.pause();
    });
  }
  const inlineObserver=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>isIntersecting?visibleVideos.add(target):visibleVideos.delete(target));
    syncInlineVideos();
  },{threshold:.2});
  inlineVideos.forEach(video=>inlineObserver.observe(video));
  document.addEventListener('visibilitychange',syncInlineVideos);
  reduced.addEventListener('change',syncInlineVideos);
  window.addEventListener('pagehide',()=>inlineVideos.forEach(video=>video.pause()));
  window.addEventListener('pageshow',syncInlineVideos);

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
  $$('button[data-direction]').forEach(button=>button.addEventListener('click',()=>{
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
  events.forEach(event=>event.addEventListener('toggle',()=>{if(event.open){events.forEach(other=>{if(other!==event)other.open=false;});markDay(event.id.replace('event-',''));}else if(!events.some(item=>item.open))markDay(null);}));
  $$('[data-plan]').forEach(b=>b.addEventListener('click',()=>{const p=data.plans.find(p=>p.months===Number(b.dataset.plan));$('#plan-title').textContent=`Участие на ${p.title}`;$('#plan-price').textContent=`${p.price} ₽`;
    sessionStorage.setItem('neurotvortsy-selected-plan',String(p.months));showDialog($('#plan-dialog'));}));

  const heroVideo=$('#hero-video');
  if(heroVideo){
    const pause=$('[data-hero-pause]'),sound=$('[data-hero-sound]');
    if(reduced.matches)heroVideo.pause();
    const sync=()=>{pause.textContent=heroVideo.paused?'Воспроизвести':'Пауза';pause.setAttribute('aria-label',heroVideo.paused?'Воспроизвести видео':'Приостановить видео');};
    pause.addEventListener('click',()=>{if(heroVideo.paused)heroVideo.play().catch(()=>{});else heroVideo.pause();});
    sound.addEventListener('click',()=>{heroVideo.muted=!heroVideo.muted;sound.setAttribute('aria-pressed',String(!heroVideo.muted));sound.lastChild.textContent=heroVideo.muted?' Включить звук':' Выключить звук';});
    heroVideo.addEventListener('play',sync);heroVideo.addEventListener('pause',sync);sync();
    const videoObserver=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)heroVideo.pause();},{threshold:.1});videoObserver.observe(heroVideo);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)heroVideo.pause();});
  }
  $$('img').forEach(img=>img.addEventListener('error',()=>{const p=empty('Изображение временно недоступно');p.style.height='100%';img.replaceWith(p);},{once:true}));

  initGlobe();
  async function initGlobe(){
    const canvas=$('#globe'),ctx=canvas.getContext('2d');if(!ctx)return;
    let visible=false,frame=0,drag=null,coast=[],velocity=0,spinAxis=[0,1,0];
    const normalize=q=>{const n=Math.hypot(...q);return q.map(v=>v/n);};
    function multiply(a,b){
      const [x,y,z,w]=a,[X,Y,Z,W]=b;
      return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z];
    }
    function axisAngle(axis,angle){const s=Math.sin(angle/2);return [...axis.map(v=>v*s),Math.cos(angle/2)];}
    const initial=multiply(axisAngle([1,0,0],-.15),axisAngle([0,1,0],.35));
    let orientation=[...initial];
    function between(a,b){
      const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const dot=a.reduce((sum,v,i)=>sum+v*b[i],0);
      if(dot<-.999999){const axis=Math.abs(a[0])<.9?[0,a[2],-a[1]]:[-a[2],0,a[0]];return [...normalize(axis),0];}
      return normalize([...cross,1+dot]);
    }
    function trackball(e){
      const r=canvas.getBoundingClientRect(),radius=r.width*275/700;
      const x=(e.clientX-r.left-r.width/2)/radius,y=-(e.clientY-r.top-r.height/2)/radius;
      const length=x*x+y*y;
      return length>1?[x/Math.sqrt(length),y/Math.sqrt(length),0]:[x,y,Math.sqrt(1-length)];
    }
    const rad=Math.PI/180;
    try{
      const response=await fetch(data.worldUrl);if(!response.ok)throw Error('map');const world=await response.json();
      const features=world.type==='FeatureCollection'?world.features:[world];
      features.forEach(f=>{const g=f.geometry||f;const polygons=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];polygons.forEach(poly=>poly.forEach(ring=>coast.push(ring.filter((_,i)=>i%1===0).map(([lon,lat])=>{const a=lat*rad,b=lon*rad;return [Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];}))));});
    }catch{canvas.setAttribute('aria-label','Схематический глобус; карта временно недоступна');}
    function project(point){
      const [x,y,z,w]=orientation,[X,Y,Z]=point;
      const tx=2*(y*Z-z*Y),ty=2*(z*X-x*Z),tz=2*(x*Y-y*X);
      return [350+(X+w*tx+y*tz-z*ty)*275,350-(Y+w*ty+z*tx-x*tz)*275,Z+w*tz+x*ty-y*tx];
    }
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
    function stop(){cancelAnimationFrame(frame);frame=0;velocity=0;}
    function coastAfterRelease(){
      let last=performance.now();
      function tick(time){
        if(!visible||document.hidden||reduced.matches){stop();return;}
        const dt=Math.min(time-last,40);last=time;
        orientation=normalize(multiply(axisAngle(spinAxis,velocity*dt),orientation));
        velocity*=Math.exp(-dt/145);draw();
        if(velocity>.000035)frame=requestAnimationFrame(tick);else stop();
      }
      frame=requestAnimationFrame(tick);
    }
    function finish(e){
      if(!drag||e.pointerId!==drag.id)return;
      const inertia=e.type==='pointerup'&&performance.now()-drag.lastTime<100&&!reduced.matches&&velocity>.000035;
      drag=null;canvas.classList.remove('is-dragging');
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(inertia)coastAfterRelease();else stop();
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      stop();const point=trackball(e);
      drag={id:e.pointerId,start:point,last:point,orientation:[...orientation],lastTime:performance.now()};
      canvas.setPointerCapture(e.pointerId);canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const point=trackball(e),now=performance.now(),delta=between(drag.last,point);
      const sine=Math.hypot(...delta.slice(0,3)),angle=2*Math.atan2(sine,delta[3]);
      if(sine>.00001){spinAxis=delta.slice(0,3).map(v=>v/sine);velocity=Math.min(angle/Math.max(now-drag.lastTime,8),.006);}
      else velocity=0;
      orientation=normalize(multiply(between(drag.start,point),drag.orientation));
      drag.last=point;drag.lastTime=now;draw();
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,finish));
    canvas.addEventListener('keydown',e=>{
      const turns={ArrowLeft:[[0,1,0],-.18],ArrowRight:[[0,1,0],.18],ArrowUp:[[1,0,0],-.18],ArrowDown:[[1,0,0],.18]};
      if(e.key!=='Home'&&!turns[e.key])return;
      e.preventDefault();stop();
      orientation=e.key==='Home'?[...initial]:normalize(multiply(axisAngle(...turns[e.key]),orientation));draw();
    });
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)draw();else stop();},{threshold:.05}).observe(canvas);
    reduced.addEventListener('change',()=>{if(reduced.matches)stop();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    window.addEventListener('pagehide',stop);
    draw();
  }
})();
