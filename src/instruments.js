const motionPref=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let minimal=false,lightKey='day',rulers=false,profileAuto=true,profilePinned=false,profileDraft=null,profileCache=null,shownPlot=null,plotAgain=false,tour=null;
const reducedMotion=()=>minimal||!!motionPref?.matches;
const lightNames={day:'Päivä',golden:'Iltavalo',dusk:'Auringonlasku',night:'Yö',cloud:'Pilvinen'};
try{minimal=localStorage.getItem('linjamaa.minimal')==='1';const key=localStorage.getItem('linjamaa.sun');if(Object.hasOwn(lightNames,key))lightKey=key}catch{}
function lighting(key,now=false){
 lightKey=key;setDaylight(key,now||reducedMotion());$('lightName').textContent=lightNames[key];$('lightIcon').innerHTML=icon(key==='cloud'?'cloud':key==='night'?'moon':'sun');
 try{localStorage.setItem('linjamaa.sun',key)}catch{}
}
lighting(lightKey,true);
$('hud').classList.toggle('still',reducedMotion());
$('lightBtn').onclick=()=>lighting(({day:'golden',golden:'dusk',dusk:'night',night:'cloud',cloud:'day'})[lightKey]);
$('ruler').classList.toggle('on',rulers);
$('ruler').onclick=()=>{rulers=!rulers;$('ruler').classList.toggle('on',rulers)};
function slideTool(){
 const btn=$('placeMenu').classList.contains('chosen')?$('placeMenu'):$('dock').querySelector('.chosen')||$('dock').querySelector('[data-mode=look]');
 if(!btn)return;
 $('cursorTab').style.transform='translate('+btn.offsetLeft+'px,'+btn.offsetTop+'px)';
 $('cursorTab').style.height=btn.offsetHeight+'px';$('cursorTab').style.width=btn.offsetWidth+'px';
 $('activeTool').textContent=editing?'Muokkaus':toolNames[mode];
}
new ResizeObserver(slideTool).observe($('dock'));
function nextPost(sign){
 const i=s.nodes.findIndex(n=>n.id===selected),n=s.nodes[(i+sign+s.nodes.length)%s.nodes.length];
 if(n){inspect(n);closeUp(n)}
}
$('prevPole').onclick=()=>nextPost(-1);$('nextPole').onclick=()=>nextPost(1);
$('closeSection').onclick=()=>{profilePinned=profileAuto=false};
$('sectionBtn').onclick=()=>{
 if(!$('sectionPanel').hidden){$('closeSection').click();return}
 profilePinned=profileAuto=true;mini(false);
 if(!profileDraft&&(!selected||!adj(selected).length)){
   const n=s.nodes.filter(n=>adj(n.id).length).sort((a,b)=>dist(a,view)-dist(b,view))[0];
   if(n)selected=n.id;else toast('Rakenna ensin johtoväli.');
 }
};
function instrumentFrame(now){
 const hide=studio||tour||$('hud').classList.contains('off');
 let graph=null;
 if(!hide&&mode!=='survey'&&profileAuto&&$('mini').hidden){
   if(profileDraft)graph=profileDraft;
   else if(selected&&(profilePinned||mode==='look'&&!$('inspect').hidden)){
     if(profileCache?.id!==selected)profileCache={id:selected,graph:sectionAtNode(lookup.get(selected))};
     graph=profileCache.graph;
   }
 }
 if(!graph&&shownPlot)drawSection(null);
 if(!!graph!==!!shownPlot){$('sectionPanel').hidden=!graph;$('sectionBtn').classList.toggle('on',!!graph)}
 if(graph&&(shownPlot!==graph||plotAgain)){
   const p=graph.plan;
   $('plotLabel').textContent=(p.focus?'P–'+num(p.focus):'VETO')+'   /   '+metres(p.length);
   plotAgain=drawSection(p,graph.models,now,!reducedMotion());
 }
 shownPlot=graph;
 const cv=$('dimensions'),ctx=cv.getContext('2d'),w=innerWidth,h=innerHeight,k=Math.min(2,devicePixelRatio);
 if(cv.width!==Math.round(w*k)||cv.height!==Math.round(h*k)){cv.width=Math.round(w*k);cv.height=Math.round(h*k)}
 ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,w,h);
 if(!hide&&workPoint&&!precise)drawSnapGuide(ctx,workPoint);
 if(!hide&&mode==='survey'){sketchSurvey(ctx);return}
 if(hide||!rulers||editing)return;
 function technical(a,b,label,off){
   if(!a||!b)return;
   const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<85)return;
   const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   if(x<100||x>w-85||y<78||y>h-46)return;
   let angle=Math.atan2(b.y-a.y,b.x-a.x);
   if(Math.cos(angle)<0){angle+=PI;off=-off}
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);
   ctx.beginPath();
   for(const t of [-d/2,d/2]){ctx.moveTo(t,0);ctx.lineTo(t,off+Math.sign(off)*6);ctx.moveTo(t-4,off+4);ctx.lineTo(t+4,off-4)}
   ctx.moveTo(-d/2,off);ctx.lineTo(d/2,off);
   ctx.strokeStyle='#07161c99';ctx.lineWidth=2.8;ctx.stroke();ctx.strokeStyle='#fff0c9';ctx.lineWidth=1;ctx.stroke();
   ctx.font='bold 12px Consolas, monospace';const width=ctx.measureText(label).width+14;
   ctx.fillStyle='#0c1a23ee';ctx.fillRect(-width/2,off-10,width,20);ctx.textAlign='center';ctx.fillStyle='#ffcb84';ctx.fillText(label,0,off+4);ctx.restore();
 }
 if(profileDraft){
   const {plan:p}=profileDraft,a=p.chain[0],b=p.chain.at(-1),foot=n=>to2(V(n.x,height(n.x,n.z)+.1,n.z));
   technical(foot(a),foot(b),metres(dist(a,b))+'  /  '+polar({dx:b.x-a.x,dz:b.z-a.z}),28);
 }else if(mode==='look'&&view.r<115){
   const n=hovered?.kind&&hovered.kind!=='farm'?hovered:lookup.get(selected);
   if(!n||!parts.has(n.id))return;
   const v=parts.get(n.id),head=topPoint(n),q=to2(head);
   if(!q||q.x<85||q.x>w-90||q.y<62||q.y>h-40)return;
   const a=v.hv[0],b=v.hv[2];
   if(n.v!==.23&&a&&b)technical(to2(a),to2(b),Math.round(1000*a.distanceTo(b))+' mm',-29);
   const high=head.y-height(n.x,n.z);
   if(view.r>12)technical(to2(V(n.x,head.y,n.z)),to2(v.root.position),high.toFixed(2).replace('.',',')+' m',56);
   const d=q.x>w-300?-1:1,xx=q.x+d*68,yy=q.y+(q.y<h-120?62:-65);
   ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(xx,yy);ctx.lineTo(xx+17*d,yy);
   ctx.strokeStyle='#10212baf';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle='#ffc274';ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle='#ffb05a';ctx.fillRect(q.x-3,q.y-3,6,6);
   const left=xx+(d===1?17:-145);
   ctx.fillStyle='#0e1e28ee';ctx.fillRect(left,yy-13,128,40);
   ctx.fillStyle='#ffb05a';ctx.fillRect(left,yy-13,2,40);ctx.font='bold 12px Consolas, monospace';ctx.fillText('P–'+num(n.id)+'  /  '+volts(n.v),left+10,yy+3);
   ctx.font='11px Consolas, monospace';ctx.fillStyle='#e3ecf1';ctx.fillText('h  '+high.toFixed(2).replace('.',',')+' m',left+10,yy+19);
 }
}
window.addEventListener('resize',()=>plotAgain=true);
function startTour(){
 const near=s.nodes.filter(n=>adj(n.id).some(e=>parts.has(otherEnd(e,n.id)?.id))).sort((a,b)=>dist(a,view)-dist(b,view));
 const start=near.find(n=>n.id===selected)||near[0];
 if(!start){toast('Rakennathan ensin pylväiden välisen linjan.');return}
 changeMode('look');keys.clear();flight=zoomTarget=null;velocity.set(0,0,0);
 const route=[start],seen=new Set([start.id]);
 for(let j=0;j<2;j++){
   let n=start;
   while(true){
     const prev=route.at(-2),dot=p=>prev?((n.x-prev.x)*(p.x-n.x)+(n.z-prev.z)*(p.z-n.z))/dist(n,p):0;
     const next=adj(n.id).map(e=>otherEnd(e,n.id)).filter(a=>a&&parts.has(a.id)&&!seen.has(a.id)).sort((a,b)=>dot(b)-dot(a))[0];
     if(!next)break;
     route.push(next);seen.add(next.id);n=next;
   }
   route.reverse();
 }
 const path=new T.CatmullRomCurve3(route.map(n=>topPoint(n).clone()));
 path.arcLengthDivisions=Math.min(10000,route.length*40);
 tour={path,length:path.getLength(),distance:0,paused:false,speed:1,from:{...view},time:0};
 $('hud').classList.add('flying');$('tourBar').hidden=false;$('tourPause').innerHTML=icon('pause');$('tourSpeed').textContent='1×';
 $('tourText').textContent='Linjalento   /   '+num(route[0].id)+' – '+num(route.at(-1).id);
}
function stopTour(){tour=null;$('tourBar').hidden=true;$('hud').classList.remove('flying')}
$('tour').onclick=startTour;$('quitTour').onclick=stopTour;
$('tourPause').onclick=()=>{tour.paused=!tour.paused;$('tourPause').innerHTML=icon(tour.paused?'play':'pause')};
$('tourSpeed').onclick=()=>{tour.speed=tour.speed===2?.5:tour.speed*2;$('tourSpeed').textContent=String(tour.speed).replace('.',',')+'×'};
function stepTour(dt){
 const a=tour;if(a.paused)return;
 a.time+=dt;
 const t=reducedMotion()?1:Math.min(1,a.time/1.45),f=t*t*(3-2*t);
 a.distance=Math.min(a.length,a.distance+dt*a.speed*10*f);
 const u=a.distance/a.length,p=a.path.getPointAt(u),d=a.path.getTangentAt(u),yaw=Math.atan2(-d.x,-d.z)+.65;
 const end={x:p.x,z:p.z,lift:p.y-height(p.x,p.z)-.67,r:11,pitch:.16+.12*Math.cos(PI*u)};
 for(const k in end)view[k]=mix(a.from[k],end[k],f);
 view.yaw+=wrapRad(yaw-view.yaw)*(t<1?Math.min(1,dt*6*f):1-Math.exp(-dt*5));
 view.lift+=Math.sin(PI*f)*3;
 $('tourDist').textContent=metres(a.distance)+' / '+metres(a.length);$('tourProgress').style.width=u*100+'%';
 if(u>=1)stopTour();
}
