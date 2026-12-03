(() => {
 'use strict';
 const canvas=document.getElementById('community-globe'),dialog=document.getElementById('community-dialog');
 if(!canvas||!dialog)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),toggle=document.querySelector('[data-community-pause]');
 const rad=Math.PI/180, size=900, center=450, radius=315;
 let points=[],coast=[],rotation=-.3,frame=0,last=0,start=0,paused=reduced.matches,drag=null,ready=false;
 const geo=(lon,lat)=>{const a=lat*rad,b=lon*rad;return [Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];};
 function inside(x,y,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
 const load=fetch(window.CLUB_DATA.worldUrl).then(r=>{if(!r.ok)throw Error('map');return r.json();}).then(world=>{
  const polygons=[];
  for(const f of world.features||[world]){const g=f.geometry||f;for(const poly of g.type==='MultiPolygon'?g.coordinates:g.type==='Polygon'?[g.coordinates]:[]){polygons.push(poly);coast.push(poly[0].map(([x,y])=>geo(x,y)));}}
  const bounded=polygons.map(poly=>({poly,minX:Math.min(...poly[0].map(p=>p[0])),maxX:Math.max(...poly[0].map(p=>p[0])),minY:Math.min(...poly[0].map(p=>p[1])),maxY:Math.max(...poly[0].map(p=>p[1]))}));
  for(let lat=-56;lat<82;lat+=2){for(let lon=-180;lon<180;lon+=2/Math.max(.25,Math.cos(lat*rad))){
    if(bounded.some(b=>lon>=b.minX&&lon<=b.maxX&&lat>=b.minY&&lat<=b.maxY&&inside(lon,lat,b.poly[0])&&!b.poly.slice(1).some(r=>inside(lon,lat,r))))points.push(geo(lon,lat));
  }}ready=true;
 }).catch(()=>{for(let lat=-75;lat<85;lat+=7)for(let lon=-180;lon<180;lon+=7)points.push(geo(lon,lat));canvas.setAttribute('aria-label','Схематический глобус. Карта временно недоступна.');ready=true;});
 function project(p,scale=1){const [x,y,z]=p,c=Math.cos(rotation),s=Math.sin(rotation),X=x*c+z*s,Z=z*c-x*s,tilt=-.2;return [center+X*radius*scale,center-(y*Math.cos(tilt)-Z*Math.sin(tilt))*radius*scale,Z*Math.cos(tilt)+y*Math.sin(tilt)];}
 function path(points,color,width=1,scale=1){ctx.beginPath();let drawing=false;for(const p of points){const [x,y,z]=project(p,scale);if(z<0){drawing=false;continue;}if(drawing)ctx.lineTo(x,y);else{ctx.moveTo(x,y);drawing=true;}}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
 const routes=[[-20,38,78,35],[0,20,110,-12],[24,54,-75,38],[38,48,140,38],[18,-25,67,25]];
 const arcs=routes.map(([x,y,a,b])=>Array.from({length:61},(_,i)=>{const t=i/60,p=geo(x+(a-x)*t,y+(b-y)*t+Math.sin(t*Math.PI)*18);return p.map(n=>n*(1+Math.sin(t*Math.PI)*.17));}));
 function draw(time){
  const t=reduced.matches?1:Math.min(1,(time-start)/1900),ease=1-Math.pow(1-Math.max(0,t),4);
  ctx.clearRect(0,0,size,size);
  ctx.globalAlpha=ease;ctx.fillStyle='#061d3a';ctx.beginPath();ctx.arc(center,center,radius,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#4b709c';ctx.lineWidth=.8;ctx.stroke();ctx.globalAlpha=1;
  for(let i=0;i<points.length;i++){
   const [x,y,z]=project(points[i]);if(z<-.08&&ease>.98)continue;
   const spread=1-ease,angle=i*2.39996,dist=380+(i%13)*15;
   const X=x*ease+(center+Math.cos(angle)*dist)*spread,Y=y*ease+(center+Math.sin(angle)*dist)*spread;
   ctx.globalAlpha=Math.max(.12,(z+1)/2);ctx.fillStyle=i%13===0?'#eff7ff':'#8cb9f0';ctx.beginPath();ctx.arc(X,Y,i%13===0?2.3:1.55,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=ease*.5;coast.forEach(r=>path(r,'#69a0dc',.6));
  ctx.globalAlpha=ease;arcs.forEach((arc,i)=>{path(arc,'#7eafe78c',.9);const p=arc[Math.floor((time*.007+i*11)%arc.length)],[x,y,z]=project(p);if(z>0){ctx.fillStyle='#e2f1ff';ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();}});
  ctx.save();ctx.translate(center,center);ctx.rotate(-.35);ctx.strokeStyle='#5084bd5c';ctx.beginPath();ctx.ellipse(0,0,405,135,0,0,Math.PI*2);ctx.stroke();ctx.restore();ctx.globalAlpha=1;
 }
 function tick(time){frame=0;if(!dialog.open||document.hidden)return;
  if(!paused&&!drag&&last)rotation+=Math.min(time-last,40)*.00008;
  last=time;draw(time);if(!paused||time-start<1900&&!reduced.matches)frame=requestAnimationFrame(tick);
 }
 function run(){if(frame)cancelAnimationFrame(frame);last=0;if(dialog.open)frame=requestAnimationFrame(tick);}
 function sync(){toggle.textContent=paused?'Вращать глобус':'Приостановить вращение';toggle.setAttribute('aria-pressed',String(paused));}
 async function assemble(){await load;if(!dialog.open)return;rotation=-.3;start=performance.now();paused=reduced.matches;sync();run();}
 document.addEventListener('globe:assemble',assemble);
 document.querySelector('[data-globe-replay]').addEventListener('click',assemble);
 toggle.addEventListener('click',()=>{paused=!paused;sync();run();});
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,rotation};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;rotation=drag.rotation+(e.clientX-drag.x)*.006;draw(performance.now());});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;});
 canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotation+=e.key==='ArrowLeft'?-.15:.15;draw(performance.now());}});
 dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);frame=0;drag=null;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else run();});
 reduced.addEventListener('change',e=>{if(e.matches){paused=true;sync();run();}});
 window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
})();
