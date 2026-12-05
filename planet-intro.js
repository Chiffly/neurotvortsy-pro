/* Native Canvas scene; arcball math follows the existing site globe.
   No third-party runtime. Land samples derive from the site's Natural Earth map. */
(() => {
 'use strict';
 const template=document.querySelector('#planet-intro-template'),replay=document.querySelector('.planet-replay');
 const dialog=template?.content.firstElementChild?.cloneNode(true);
 if(!dialog||!replay||typeof dialog.showModal!=='function')return;
 document.body.append(dialog);
 const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer:coarse)');
 const key='neurotvortsy:intro:seen:v1';
 const enter=dialog.querySelector('.planet-enter'),skip=dialog.querySelector('.planet-skip');
 const plus=dialog.querySelector('[data-zoom=in]'),minus=dialog.querySelector('[data-zoom=out]');
 const status=dialog.querySelector('[data-planet-status]');
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const norm=q=>{const n=Math.hypot(...q)||1;return q.map(v=>v/n);};
 const mul=([x,y,z,w],[X,Y,Z,W])=>[w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z];
 const axis=(a,t)=>{const s=Math.sin(t/2);return [...a.map(v=>v*s),Math.cos(t/2)];};
 const initial=mul(axis([1,0,0],.22),axis([0,1,0],-.38));
 function between(a,b){
  const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d=a.reduce((s,v,i)=>s+v*b[i],0);
  return d<-.99999?[...norm(Math.abs(a[0])<.9?[0,a[2],-a[1]]:[-a[2],0,a[0]]),0]:norm([...c,1+d]);
 }
 function rotate([X,Y,Z],[x,y,z,w]){const a=2*(y*Z-z*Y),b=2*(z*X-x*Z),c=2*(x*Y-y*X);return [X+w*a+y*c-z*b,Y+w*b+z*a-x*c,Z+w*c+x*b-y*a];}
 let seed=5721;
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const stars=Array.from({length:190},()=>[rand(),rand(),rand(),rand()]);
 let points=[];
 function prepare(rows){points=rows.map((p,i)=>({p:p.slice(0,3),land:p[3],sx:(rand()-.5)*8,sy:(rand()-.5)*6,sz:rand()*3,delay:rand()*.16,size:.7+rand()*.55,i}));}
 // Useful fallback even if the land resource cannot be fetched.
 prepare(Array.from({length:1700},(_,i)=>{const y=1-2*(i+.5)/1700,a=i*2.39996323,r=Math.sqrt(1-y*y);return [r*Math.sin(a),y,r*Math.cos(a),0];}));
 fetch(dialog.dataset.points).then(r=>{if(!r.ok)throw Error('map');return r.json();}).then(rows=>{prepare(rows);wake();}).catch(()=>{});
 let W=0,H=0,R=0,cx=0,cy=0,zoom=1,orientation=[...initial];
 let raf=0,last=0,started=0,exitAt=0,closeTimer=0,drag=null,spinAxis=[0,1,0],velocity=0;
 let pointer={x:-9999,y:-9999,strength:0,target:0},waves=[],oldOverflow='',returnFocus=null,pausedVideos=new Set();
 const pointers=new Map();let pinch=null,manual=false,leaving=false;
 function resize(){
  if(!dialog.open)return;
  W=dialog.clientWidth;H=dialog.clientHeight;const dpr=Math.min(devicePixelRatio||1,coarse.matches?1.5:2);
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  cx=W*.5;cy=H*(W<=760?.44:.45);R=Math.min(W*(W<=760?.43:.30),H*.34);wake();
 }
 function track(e){const x=(e.clientX-cx)/(R*zoom),y=-(e.clientY-cy)/(R*zoom),s=x*x+y*y;return s>1?[x/Math.sqrt(s),y/Math.sqrt(s),0]:[x,y,Math.sqrt(1-s)];}
 function wake(){if(dialog.open&&!document.hidden&&!raf)raf=requestAnimationFrame(draw);}
 function draw(now){
  raf=0;if(!dialog.open||document.hidden)return;
  const dt=Math.min(now-(last||now),40);last=now;
  const progress=reduced.matches?1:clamp((now-started)/3200,0,1),flight=exitAt?clamp((now-exitAt)/850,0,1):0;
  if(exitAt)dialog.style.opacity=String(1-clamp((flight-.65)/.35,0,1));
  if(progress===1&&dialog.dataset.state==='assembling'){dialog.dataset.state='ready';status.textContent='Более 800 участников · один мир творчества';}
  if(!drag&&!pinch&&velocity>.00002&&!reduced.matches){orientation=norm(mul(axis(spinAxis,velocity*dt),orientation));velocity*=Math.exp(-dt/230);}else if(velocity<=.00002)velocity=0;
  const diff=pointer.target-pointer.strength;pointer.strength+=diff*Math.min(1,dt/90);if(Math.abs(diff)<.003)pointer.strength=pointer.target;
  ctx.clearRect(0,0,W,H);
  const exitScale=1+flight*flight*9,radius=R*zoom*exitScale;
  const globeAlpha=clamp((progress-.2)/.6,0,1)*(1-flight*.8);
  const rim=ctx.createRadialGradient(cx-radius*.25,cy-radius*.3,0,cx,cy,radius*1.07);
  rim.addColorStop(0,`rgba(30,60,118,${globeAlpha*.32})`);rim.addColorStop(.85,`rgba(8,19,44,${globeAlpha*.4})`);rim.addColorStop(.94,`rgba(79,130,236,${globeAlpha*.16})`);rim.addColorStop(1,'rgba(40,76,155,0)');
  ctx.fillStyle=rim;ctx.beginPath();ctx.arc(cx,cy,radius*1.07,0,Math.PI*2);ctx.fill();
  // Star travel only belongs to the assembly and exit, never an idle loop.
  for(const [x,y,z,a] of stars){
   const travel=(1-progress)*.5+flight*2,px=cx+(x-.5)*W*(1+travel*z),py=cy+(y-.5)*H*(1+travel*z);
   ctx.fillStyle=`rgba(181,205,255,${(.1+a*.35)*(1-flight*.5)})`;ctx.fillRect(px,py,.6+z,.6+z);
   if(flight>0||progress<.7){ctx.strokeStyle=`rgba(164,193,248,${a*.16})`;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+(px-cx)*travel*.04,py+(py-cy)*travel*.04);ctx.stroke();}
  }
  const view=mul(axis([0,1,0],(1-progress)*1.25),orientation),fade=1-Math.pow(flight,3);
  waves=waves.filter(w=>now-w.t<1500);
  for(const p of points){
   if((coarse.matches||W<600)&&p.i%2)continue;
   const [x,y,z]=rotate(p.p,view),t=clamp((progress-p.delay)/(1-p.delay),0,1),ease=1-Math.pow(1-t,3);
   const perspect=3.8/(3.8-z*.15);
   let px=cx+(x*ease+p.sx*(1-ease))*radius*perspect,py=cy-(y*ease+p.sy*(1-ease))*radius*perspect;
   let brightness=p.land?(.23+.77*Math.max(0,z)):(.08+.17*Math.max(0,z));
   if(z<0&&ease>.8)brightness*=.18;
   let size=p.size*(p.land?1.1:.7)*(.6+.4*Math.max(0,z))*Math.min(3,zoom*exitScale);
   const dx=px-pointer.x,dy=py-pointer.y,d=Math.hypot(dx,dy),reach=coarse.matches?70:100;
   if(d<reach&&z>0&&pointer.strength&&!reduced.matches){const force=Math.pow(1-d/reach,2)*19*pointer.strength;px+=dx/(d||1)*force;py+=dy/(d||1)*force;brightness+=force*.015;}
   for(const wave of waves){
    const age=(now-wave.t)/1500,angle=Math.acos(clamp(p.p.reduce((sum,v,i)=>sum+v*wave.p[i],0),-1,1));
    const strength=Math.max(0,1-Math.abs(angle-age*3.4)/.15)*(1-age);
    if(strength&&z>0){brightness+=strength*.85;size+=strength*1.6;}
   }
   ctx.fillStyle=p.land?`rgba(${165+Math.round(70*Math.max(0,z))},${193+Math.round(48*Math.max(0,z))},255,${Math.min(1,brightness)*fade})`:`rgba(86,133,227,${brightness*fade})`;
   ctx.beginPath();ctx.arc(px,py,Math.max(.3,size),0,Math.PI*2);ctx.fill();
  }
  if(progress<1||exitAt||velocity||waves.length||pointer.strength!==pointer.target)wake();
 }
 function setZoom(value){zoom=clamp(value,.7,1.55);plus.disabled=zoom>=1.55;minus.disabled=zoom<=.7;wake();}
 function pauseUnderlay(e){if(dialog.open&&e.target instanceof HTMLVideoElement){pausedVideos.add(e.target);e.target.pause();}}
 function markSeen(){try{localStorage.setItem(key,'1');}catch{}}
 function open(isManual){
  if(dialog.open)return;
  manual=isManual;leaving=false;returnFocus=document.activeElement;oldOverflow=document.documentElement.style.overflow;
  orientation=[...initial];zoom=1;velocity=0;waves=[];drag=null;pinch=null;pointers.clear();pointer={x:-9999,y:-9999,strength:0,target:0};exitAt=0;last=0;
  dialog.dataset.state=reduced.matches?'ready':'assembling';status.textContent=reduced.matches?'Более 800 участников · один мир творчества':'Собираем мир нейротворцов';
  dialog.style.opacity='1';dialog.showModal();document.documentElement.style.overflow='hidden';
  document.querySelectorAll('video').forEach(v=>{if(!v.paused){pausedVideos.add(v);v.pause();}});
  document.addEventListener('play',pauseUnderlay,true);started=performance.now();resize();setZoom(1);dialog.focus({preventScroll:true});
 }
 function finish(){
  clearTimeout(closeTimer);closeTimer=0;cancelAnimationFrame(raf);raf=0;exitAt=0;velocity=0;drag=null;pinch=null;waves=[];pointers.clear();
  document.removeEventListener('play',pauseUnderlay,true);dialog.close();document.documentElement.style.overflow=oldOverflow;markSeen();
  for(const v of pausedVideos){const r=v.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight&&!document.hidden&&!reduced.matches)v.play().catch(()=>{});}pausedVideos.clear();
  const focus=manual?returnFocus:document.querySelector('.hero-actions a');focus?.focus({preventScroll:true});
 }
 function leave(fly){
  if(!dialog.open||leaving)return;leaving=true;markSeen();
  if(!fly||reduced.matches){finish();return;}
  dialog.dataset.state='entering';exitAt=performance.now();wake();closeTimer=setTimeout(finish,900);
 }
 function ripple(e){
  const x=(e.clientX-cx)/(R*zoom),y=-(e.clientY-cy)/(R*zoom),s=x*x+y*y;
  if(s>1||reduced.matches)return;
  const [a,b,c,d]=orientation;waves.push({p:rotate([x,y,Math.sqrt(1-s)],[-a,-b,-c,d]),t:performance.now()});waves=waves.slice(-3);wake();
 }
 canvas.addEventListener('pointerdown',e=>{
  if(leaving||e.button!==0)return;velocity=0;pointer.target=0;canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),zoom};drag=null;return;}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:track(e),last:track(e),q:[...orientation],time:performance.now(),moved:false};
 });
 canvas.addEventListener('pointermove',e=>{
  if(leaving)return;
  if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()];setZoom(pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.distance));return;}
  if(drag&&drag.id===e.pointerId){
   const p=track(e),delta=between(drag.last,p),s=Math.hypot(...delta.slice(0,3)),now=performance.now();
   if(s>.00001){spinAxis=delta.slice(0,3).map(v=>v/s);velocity=Math.min(2*Math.atan2(s,delta[3])/Math.max(now-drag.time,8),.005);}
   orientation=norm(mul(between(drag.start,p),drag.q));drag.last=p;drag.time=now;drag.moved||=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5;wake();
  }else if(!coarse.matches){pointer.x=e.clientX;pointer.y=e.clientY;pointer.target=1;wake();}
 });
 function release(e){
  pointers.delete(e.pointerId);
  if(pinch){pinch=null;drag=null;velocity=0;}
  else if(drag?.id===e.pointerId){if(!drag.moved&&e.type==='pointerup'){ripple(e);velocity=0;}else if(e.type!=='pointerup'||performance.now()-drag.time>100)velocity=0;drag=null;}
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);wake();
 }
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
 canvas.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))release(e);});
 canvas.addEventListener('pointerleave',()=>{pointer.target=0;wake();});
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(!leaving)setZoom(zoom-e.deltaY*.001);},{passive:false});
 dialog.addEventListener('keydown',e=>{
  if(e.target!==dialog&&e.target!==canvas)return;
  const turns={ArrowLeft:[[0,1,0],-.16],ArrowRight:[[0,1,0],.16],ArrowUp:[[1,0,0],-.16],ArrowDown:[[1,0,0],.16]};
  if(turns[e.key]){e.preventDefault();velocity=0;orientation=norm(mul(axis(...turns[e.key]),orientation));wake();}
  else if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom+.15);}
  else if(e.key==='-'){e.preventDefault();setZoom(zoom-.15);}
  else if(e.key==='Home'){e.preventDefault();orientation=[...initial];velocity=0;setZoom(1);}
  else if(e.key==='Enter'){e.preventDefault();leave(true);}
 });
 plus.addEventListener('click',()=>setZoom(zoom+.15));minus.addEventListener('click',()=>setZoom(zoom-.15));
 enter.addEventListener('click',()=>leave(true));skip.addEventListener('click',()=>leave(false));
 replay.addEventListener('click',()=>open(true));dialog.addEventListener('cancel',e=>{e.preventDefault();leave(false);});
 new ResizeObserver(resize).observe(dialog);
 reduced.addEventListener('change',()=>{velocity=0;waves=[];pointer.target=0;if(exitAt)finish();else wake();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else{last=0;wake();}});
 window.addEventListener('pagehide',()=>{if(dialog.open)finish();});
 replay.hidden=false;
 let seen=false;try{seen=localStorage.getItem(key)==='1';}catch{}
 if(!seen&&!location.hash)open(false);
})();
