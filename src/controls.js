const view={x:0,z:0,lift:9.06,r:9.85,pitch:-.035,yaw:.62},keys=new Set();
let zoomTarget=null,velocity=V(),precise=false,angleLock=false,zoomAnchor=null,pinch=null;
const touches=new Map();
let gesture=null,flight=null,mouse=null,previewDirty=false,lastTouch=null;
const ray=new T.Raycaster(),ndc=new T.Vector2();
const aimPoint=()=>V(view.x,height(view.x,view.z)+view.lift,view.z);
const point2=e=>({x:e.clientX,y:e.clientY});
function setCam(){
 const p=aimPoint(),r=view.r*Math.cos(view.pitch),x=p.x+r*Math.sin(view.yaw),z=p.z+r*Math.cos(view.yaw);
 camera.near=clamp(view.r*.007,.035,.92);
 camera.updateProjectionMatrix();camera.position.set(x,Math.max(height(x,z)+.72,p.y+view.r*Math.sin(view.pitch)),z);
 camera.lookAt(p);if(studio?.photo)camera.rotateZ(studio.roll*PI/180);camera.updateMatrixWorld(true);sky.position.copy(camera.position);
 $('needle').setAttribute('transform','rotate('+(view.yaw*180/PI)+' 40 40)');
 $('bearing').textContent=num((Math.round(-view.yaw*180/PI)%360+360)%360)+'°';
 $('rangeRead').textContent='R  '+view.r.toFixed(view.r<15?1:0).replace('.',',')+' m';
 scene.fog.density=Math.max(.00105,.00218/(1+Math.max(0,camera.position.y-18)/216));
 const lbl='I  '+Math.round(view.x)+'     P  '+Math.round(-view.z)+'   m';
 if($('coords').textContent!==lbl)$('coords').textContent=lbl;
 refreshShadows(p,view.r);
}
function flyTo(p,r,pitch,yaw){
 zoomTarget=null;velocity.set(0,0,0);
 const turn=yaw-view.yaw,short=Math.atan2(Math.sin(turn),Math.cos(turn));
 flight={time:performance.now(),duration:reducedMotion()?1:studio?690:mode==='look'||editing?Math.min(1260,510+dist(view,p)*3):394,from:{...view},to:{x:p.x,z:p.z,lift:clamp(p.y-height(p.x,p.z),.22,72),r:clamp(r,studio?.28:1.05,915),pitch,yaw:view.yaw+short},t:0};
}
function overview(){
 const box=new T.Box3();
 for(const n of s.nodes)box.expandByPoint(V(n.x,height(n.x,n.z)+6,n.z));
 const p=box.getCenter(V()),extent=box.getSize(V());
 const d=Math.max(65,extent.x/camera.aspect,extent.z);
 const yaw=camera.aspect>1.3&&extent.z>extent.x*1.25?.94:.18;
 flyTo(p,d*(innerHeight<550?1.74:1.55),1.12,yaw);
}
function closeUp(n=lookup.get(selected)){
 if(!editing&&mode!=='look')changeMode('look');
 if(!n||n.kind==='farm'){
   const p=aimPoint();n=s.nodes.reduce((a,b)=>dist(p,b)<dist(p,a)?b:a);
 }
 selected=n.id;const anchor=topPoint(n).clone();anchor.y-=n.kind==='tx'?2.35:n.arm==='hook'?1.3:n.kind==='switch'?1.6:.76;
 flyTo(anchor,n.kind==='tx'?12.4:n.v===.23?4.7:n.v===45?8.3:6.4,-.127,n.yaw+.37);
}
function zoom(factor,pointer=null){
 flight=null;
 const r=clamp((zoomTarget?.r||view.r)*factor,studio?.28:1.05,915);
 const tgt=zoomTarget||{x:view.x,z:view.z,lift:view.lift,r:view.r,pitch:view.pitch};
 if(!studio&&pointer&&factor<1&&view.r>10){
   const node=hitTest(pointer).node;
   const h=node?topPoint(node):groundAt(pointer);
   if(h&&dist(tgt,h)<view.r*1.35){
     const t=clamp(1-r/tgt.r,0,.51);
     tgt.x=mix(tgt.x,h.x,t);tgt.z=mix(tgt.z,h.z,t);
     if(node)tgt.lift=mix(tgt.lift,h.y-height(node.x,node.z)-.8,t);
   }
 }
 if(r>22&&factor>1)tgt.pitch=Math.max(tgt.pitch,Math.min(.94,Math.log(r/22)*.45));
 tgt.r=r;zoomTarget=tgt;
}
function bound(){
 if(!Number.isFinite(view.x+view.z)){view.x=0;view.z=0}
 view.lift=clamp(view.lift,.25,72);view.pitch=clamp(view.pitch,-.88,1.553);
 view.r=clamp(view.r,studio?.28:1.05,915);
}
function pan(side,fwd){
 const c=Math.cos(view.yaw),sn=Math.sin(view.yaw);
 view.x+=side*c-fwd*sn;view.z-=side*sn+fwd*c;bound();
}
function updateCamera(dt){
 if(tour){stepTour(dt);setCam();return}
 studioFrame(dt);
 let changed=false;
 if(flight){
   flight.t=clamp((performance.now()-flight.time)/flight.duration,0,1);
   const v=flight.t,t=v*v*v*(10+v*(6*v-15));
   for(const k of Object.keys(view))view[k]=mix(flight.from[k],flight.to[k],t);
   view.r=Math.exp(mix(Math.log(flight.from.r),Math.log(flight.to.r),t));
   view.lift+=Math.sin(t*PI)*Math.min(29,dist(flight.from,flight.to)*.18);
   if(v>=1)flight=null;bound();changed=true;
 }
 if(zoomTarget){
   const k=1-Math.exp(-dt*20);
   for(const name of Object.keys(zoomTarget))view[name]=mix(view[name],zoomTarget[name],k);
   if(Math.abs(view.r-zoomTarget.r)<.004*view.r){Object.assign(view,zoomTarget);zoomTarget=null}
   bound();changed=true;
 }
 const speed=dt*(keys.has('shift')?2.1:1)*clamp(view.r*.82,3,200);
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
 const side=axis('d','a')+axis('arrowright','arrowleft'),fwd=axis('w','s')+axis('arrowup','arrowdown'),up=axis('e','q');
 const desired=V(side,up,fwd);if(desired.lengthSq()>1)desired.normalize();
 velocity.lerp(desired,1-Math.exp(-dt*(desired.lengthSq()?18:25)));
 if(velocity.lengthSq()>.0001){
   flight=null;zoomTarget=null;view.lift+=velocity.y*speed*.67;pan(velocity.x*speed,velocity.z*speed);changed=true;
 }
 if(gesture?.type==='line'&&mouse&&gesture.moved){
   const x=mouse.x<16?-1:mouse.x>innerWidth-16?1:0,z=mouse.y<16?1:mouse.y>innerHeight-16?-1:0;
   if(x||z){pan(x*speed,z*speed);changed=true}
 }
 if(changed)previewDirty=true;
 setCam();
}
function aimRay(p){
 ndc.set(p.x/innerWidth*2-1,1-p.y/innerHeight*2);
 ray.setFromCamera(ndc,camera);
}
function groundAt(p){
 aimRay(p);
 return terrainHit(ray.ray);
}
function to2(p){
 const a=p.clone().project(camera);
 if(a.z>1||a.z< -1)return null;
 return {x:(1+a.x)*innerWidth/2,y:(1-a.y)*innerHeight/2};
}
const highlight=$('points'), pen=highlight.getContext('2d');
let pointsShowing=false;
function markers(){
 const build=mode!=='look'&&!editing&&mode!=='survey';
 if(!inSupports()&&(studio||tour||(view.r<49&&!build&&!mapPower)||$('hud').classList.contains('off')||editing)){
   if(pointsShowing)pen.clearRect(0,0,innerWidth,innerHeight);
   pointsShowing=false;return;
 }
 pointsShowing=true;
 const ratio=Math.min(2,window.devicePixelRatio||1);
 if(highlight.width!==Math.round(innerWidth*ratio)||highlight.height!==Math.round(innerHeight*ratio)){
   highlight.width=Math.round(innerWidth*ratio);highlight.height=Math.round(innerHeight*ratio);
   pen.setTransform(ratio,0,0,ratio,0,0);
 }
 pen.clearRect(0,0,innerWidth,innerHeight);
 if(inSupports())return;
 const level=mapPower?1:clamp((view.r-50)/92,0,1);
 const project=new Map([...lookup.values()].map(n=>[n.id,to2(topPoint(n))]));
 if(level>0)for(const e of s.edges){
   const a=project.get(e.a),b=project.get(e.b);if(!a||!b)continue;
   if(moving&&(e.a===moving.id||e.b===moving.id))continue;
   pen.globalAlpha=.78*level;pen.beginPath();pen.moveTo(a.x,a.y);pen.lineTo(b.x,b.y);
   pen.lineWidth=4;pen.strokeStyle='#142e3d';pen.stroke();
   pen.lineWidth=1.8;pen.strokeStyle=hoverWire===e?'#ffffff':mapPower?(edgeLive(e)?'#87ffc4':'#ff7162'):!edgeLive(e)?'#e0e9ec':e.v===.23?'#86e1ff':e.v===45?'#ff8b67':'#ffce54';pen.stroke();
 }
 const start=gesture?.start||lineStart;
 if(start&&!start.id){
   const p=to2(V(start.x,height(start.x,start.z)+.1,start.z));
   if(p){
     pen.globalAlpha=1;
     pen.beginPath();pen.arc(p.x,p.y,8,0,2*PI);
     pen.fillStyle='#153144';pen.fill();pen.strokeStyle='#fff';pen.lineWidth=1.6;pen.stroke();
     pen.beginPath();pen.arc(p.x,p.y,4.7,0,2*PI);pen.fillStyle='#abffc0';pen.fill();
   }
 }
 for(const n of lookup.values()){
   if(moving===n||n.kind==='farm'&&!(mode==='line'&&cfg.v===.23)&&!(mapPower&&adj(n.id).length))continue;
   const p=project.get(n.id);if(!p||p.x<0||p.y<0||p.x>innerWidth||p.y>innerHeight)continue;
   const hot=hovered===n||start===n||mouse&&Math.hypot(p.x-mouse.x,p.y-mouse.y)<16;
   const feed=n.kind==='source',tx=n.kind==='tx',valid=mode!=='line'||supports(n,cfg.v);
   const label=n.kind==='farm'?n.model.name:n.kind==='switch'?(n.open?'Erotin auki':'Erotin'):feed?'Syöttö 20 / 45 kV':tx?volts(n.v)+' → 0,4 kV':hot?n.kind==='farm'?n.model.name:volts(n.v):'';
   const radius=hot?8:feed||tx?6.6:build?5.4:3.9;
   pen.globalAlpha=hot?1:!valid?.48:build||mapPower?.97:clamp((view.r-49)/36,.05,.93);
   pen.fillStyle='#132738';pen.fillRect(p.x-radius-1,p.y-radius-1,radius*2+2,radius*2+2);
   pen.fillStyle=mapPower?(!energy.get(n.id).size||n.open?'#ff8b79':'#98f8b6'):start===n?'#b9ffba':hot?'#fff':!energy.get(n.id).size?'#dce4ec':n.v===.23?'#91dcff':'#ffd05b';
   pen.fillRect(p.x-radius+1,p.y-radius+1,radius*2-2,radius*2-2);
   if(hot||selected===n.id&&!build){
     pen.strokeStyle=mode==='erase'?'#ff8065':'white';pen.lineWidth=1.6;
     const gap=radius+5;
     pen.beginPath();
     for(const dx of [-1,1])for(const dy of [-1,1]){
       pen.moveTo(p.x+dx*(gap-6),p.y+dy*gap);pen.lineTo(p.x+dx*gap,p.y+dy*gap);pen.lineTo(p.x+dx*gap,p.y+dy*(gap-6));
     }
     pen.stroke();
   }
   if(label&&(!hot||!build)&&view.r>37){
     pen.font='600 11px Segoe UI, sans-serif';const w=pen.measureText(label).width+14;
     const blocked=p.y<85&&p.x+11+w>innerWidth-$('finance').offsetWidth-24;
     const x=blocked||p.x+11+w>innerWidth?p.x-11-w:p.x+11;
     pen.fillStyle='#142934f2';pen.beginPath();pen.roundRect(x,p.y-10,w,20,5);pen.fill();
     pen.fillStyle='#ffffff';pen.fillText(label,x+7,p.y+4);
   }
 }
 pen.globalAlpha=1;
 if(build&&ghostCount>0){
   for(let i=0;i<ghostCount;i++){
     const g=ghostCopies[i],pt=to2(g.position);
     if(!pt)continue;
     const invalid=g.children[0]?.material===errorMat;
     pen.strokeStyle=invalid?'#ff755f':'#ffdc62';pen.lineWidth=2;pen.beginPath();pen.ellipse(pt.x,pt.y,i===ghostCount-1?10:6,i===ghostCount-1?6:4,0,0,PI*2);pen.stroke();
   }
 }
}
function closestSegment(q,a,b){
 if(!a||!b)return Infinity;
 const x=b.x-a.x,y=b.y-a.y,len=x*x+y*y;
 const t=clamp(((q.x-a.x)*x+(q.y-a.y)*y)/(len||1),0,1);
 return Math.hypot(a.x+x*t-q.x,a.y+y*t-q.y);
}
function hitTest(p,wires=false,allowFarm=false,posts=true){
 aimRay(p);
 let best=Infinity,node=null,edge=null,score=clamp(8+2200/view.r,9,16),t=.5;
 if(posts)for(const n of s.nodes){
   const vis=parts.get(n.id),a=to2(vis.root.position),b=to2(topPoint(n));
   const d=closestSegment(p,a,b);
   if(d<score){score=d;node=n}
   if(view.r<80&&d<Math.max(28,innerHeight*5/Math.max(1,camera.position.distanceTo(vis.root.position)-12))){
     // Use the lightweight silhouettes for picking even when a close-up
     // draws the full GLB. This keeps pointer motion independent of mesh detail.
     const hit=ray.intersectObjects(vis.root.children.filter(o=>o.userData.level!==1),false)[0];
     if(hit&&hit.distance<best){best=hit.distance;node=n;score=-1}
   }
 }
 if(!node&&allowFarm){
   for(const f of farms){
     const a=to2(f.service);
     if(a&&Math.hypot(a.x-p.x,a.y-p.y)<15){node=f;break}
     if(!f.model.visible||!a||Math.hypot(a.x-p.x,a.y-p.y)>innerHeight*22/Math.max(2,camera.position.distanceTo(f.service)))continue;
     const hit=ray.intersectObject(f.model,true)[0];
     if(hit&&hit.distance<best){best=hit.distance;node=f}
   }
 }
 if(wires&&!node){
   score=mode==='erase'?10:8;
   for(const e of s.edges){
     const a=visualOf(lookup.get(e.a)),b=visualOf(lookup.get(e.b));
     const groups=spansBetween(a,b,e.v,e.runs);
     if(view.r>72)groups.push([topPoint(lookup.get(e.a)),topPoint(lookup.get(e.b))]);
     for(const [u,w] of groups){
       const line=hanging(u,w,e.v,8).map(to2);
       for(let i=1;i<line.length;i++){
         const a=line[i-1],b=line[i],d=closestSegment(p,a,b);
         if(d<score){
           const x=b.x-a.x,y=b.y-a.y;
           const part=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
           score=d;edge=e;t=(i-1+part)/8;
         }
       }
     }
   }
 }
 return {node,edge,t};
}
function positionForLine(p,finish,start=null){
 const hit=adjustHit(p,finish&&cfg.v===.23);
 if(hit.node){hovered=hit.node;return hit.node}
 const point=groundAt(p);if(!point)return null;
 if(hit.edge){
   const insert=insertion(hit,point,'pole');
   if(insert){hoverWire=hit.edge;return {x:insert.n.x,z:insert.n.z,insert,snap:hit.mid?'Jänteen keskipiste':'Johtolinja'}}
   if(hit.edge.v!==cfg.v)point.snap='Risteys · ei liitosta';
 }
 const back=start?.id?adj(start.id).filter(e=>e.v===cfg.v):[];
 const ref=back.length===1?otherEnd(back[0],start.id):null;
 const end=groundSnap(point,start,ref);
 if(point.snap)end.snap=point.snap;
 return end;
}
function clearLine(){
 lineStart=null;clearPreview();hints();
}
function cancelGesture(){
 mixer.step(0,false);
 if(gesture&&canvas.hasPointerCapture(gesture.pointerId))canvas.releasePointerCapture(gesture.pointerId);
 gesture=null;mouse=null;previewDirty=false;canvas.style.cursor=cursor();
}
function canConvert(n){return n?.kind==='pole'&&['tx','switch'].includes(mode)&&n.v===cfg.v}
function placement(p){
 const point=groundSnap(groundAt(p));
 if(!point||precise)return {point};
 const hit=adjustHit(p);
 const insert=insertion(hit,point,mode);
 if(insert)hoverWire=hit.edge;
 return {point,insert,blocked:hit.node||hit.edge&&!insert&&hit.edge.v!==cfg.v};
}
function refreshPreview(){
 clearPreview();previewDirty=false;
 if(studio&&!inSupports()||tour||!mouse||modal.open||editing||flight||pinch||gesture&&!['line','place'].includes(gesture.type))return;
 if(inSupports()){hoverBrace(mouse);return}
 if(mode==='survey'){surveyHover(mouse);return}
 if(mode==='stay'){hoverBrace(mouse);return}
 if(mode==='look'){
   if($('hud').classList.contains('off'))return;
   const {node}=hitTest(mouse);hovered=node;
   canvas.style.cursor=node?'pointer':'grab';
   return;
 }
 if(mode==='line'){
   const start=gesture?.start||lineStart;
   const dest=positionForLine(mouse,!!start,start);workPoint=dest;
   if(!dest)return;
   if(start&&dist(start,dest)>2)showPlan(start,dest,mouse);
   else if(start){if(!start.id)ghostAt(makeNew(start,s.next,'pole',start.insert?.n.yaw??cfg.yaw));measure(mouse,'Valitse seuraava piste  ·  Esc peruu')}
   else if(dest.id)measure(mouse,title(dest)+' '+num(dest.id)+'  ·  '+(dest.kind==='source'?'20 / 45 kV':volts(dest.v)));
   else if(dest.insert){
     const ins=dest.insert;ghostInsert(ins,!!ins.reason);
     measure(mouse,ins.reason||'Aloita haara johdosta'+(s.sandbox?'':'  ·  '+euros(costOf(ins.n))),!!ins.reason);
   }else{
     const n=makeNew(dest,s.next),reason=legalPoint(n);
     ghostAt(n,!!reason);measure(mouse,reason||dest.snap||'Aloita uusi linja',!!reason);
   }
 }else if(mode==='erase'){
   const hit=hitTest(mouse,true);hovered=hit.node;hoverWire=hit.edge;
   if(hit.node?.kind==='source')measure(mouse,'Kiinteä syöttöpiste');
   else if(hit.node)measure(mouse,'Pura '+title(hit.node).toLowerCase()+' ja '+adj(hit.node.id).length+(adj(hit.node.id).length===1?' jänne':' jännettä'),true);
   else if(hit.edge)measure(mouse,'Pura johto  ·  '+metres(hit.edge.length),true);
 }else if(mode==='move'){
   workPoint=groundSnap(groundAt(mouse));
   const plan=movePlan(workPoint,true);
   if(plan)measure(mouse,plan.reason||'Siirrä '+metres(dist(plan.n,moving))+(s.sandbox?'':'  ·  '+euros(plan.cost)),!!plan.reason);
 }else{
   const {point:p,insert,blocked}=placement(mouse);if(!p)return;
   workPoint=insert?{x:insert.n.x,z:insert.n.z,snap:'Johtolinja'}:blocked?null:p;
   if(blocked){
     if(canConvert(blocked))measure(mouse,mode==='tx'?'Muuta pylväs muuntamoksi':'Muuta pylväs erottimeksi');
     else measure(mouse,blocked.id?'Paikassa on jo pylväs.':'Johdon jännitetaso on eri.',true);
     return;
   }
   const n=insert?.n||makeNew(p,s.next,mode),bad=insert?.reason||legalPoint(n)||(!affordable(costOf(n))?'Kassa ei riitä.':'');
   if(insert)ghostInsert(insert,!!bad);else ghostAt(n,!!bad);
   measure(mouse,bad||(insert?'Lisää linjaan':p.snap||'Sijoita')+'  ·  '+title(n)+(s.sandbox?'':'  ·  '+euros(costOf(n))),!!bad);
 }
}
function pinchData(){
 const [a,b]=Array.from(touches.values());
 return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.max(4,Math.hypot(a.x-b.x,a.y-b.y)),theta:Math.atan2(b.y-a.y,b.x-a.x)};
}
function gestureKeys(e){
 precise=e.altKey;angleLock=e.shiftKey;
}
function startView(){
 flight=null;zoomTarget=null;velocity.set(0,0,0);
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(modal.open)return;
 if(tour)stopTour();hidePopups();
 e.preventDefault();gestureKeys(e);canvas.focus({preventScroll:true});
 if(flight&&mode!=='look'&&!editing&&e.button===0){
   flight.duration=1;mouse=point2(e);previewDirty=true;return;
 }
 startView();
 if(e.pointerType==='touch'){
   touches.set(e.pointerId,point2(e));canvas.setPointerCapture(e.pointerId);
   if(touches.size>=2){gesture=null;pinch=pinchData();clearPreview();return}
 }
 if(gesture)return;
 clearPreview();mouse=point2(e);
 const type=e.button===1?'pan':inSupports()&&e.button===0?'place':e.button===2||editing||studio?'orbit':mode==='look'?(view.r>32?'lookpan':'orbit'):mode==='line'?'line':mode==='erase'?'erase':'place';
 let start=type==='line'?(lineStart||positionForLine(mouse,false)):null;
 if(type==='line'&&!start){toast('Aloita pylväästä tai maastosta.',true);return}
 if(start?.insert?.reason){toast(start.insert.reason,true);return}
 const anchor=(inSupports()||mode==='stay')&&type==='place'?anchorAt(mouse):-1;
 gesture={type,start,last:mouse,origin:mouse,moved:false,pointerId:e.pointerId,button:e.button,anchor};
 if(anchor>=0)grabAnchor(anchor);
 canvas.setPointerCapture(e.pointerId);
 if(['pan','lookpan','orbit'].includes(type))canvas.style.cursor='grabbing';
});
canvas.addEventListener('pointermove',e=>{
 if(touches.has(e.pointerId)){
   touches.set(e.pointerId,point2(e));
   if(pinch&&touches.size>=2){
     const n=pinchData(),scale=view.r*.98/innerHeight;
     view.r*=pinch.d/n.d;view.yaw+=wrapRad(n.theta-pinch.theta);pan((pinch.x-n.x)*scale,(n.y-pinch.y)*scale);
     pinch=n;return;
   }
 }
 if(gesture&&e.pointerId!==gesture.pointerId)return;
 gestureKeys(e);mouse=point2(e);previewDirty=true;
 if(!gesture)return;
 const dx=mouse.x-gesture.last.x,dy=mouse.y-gesture.last.y;
 if(Math.hypot(mouse.x-gesture.origin.x,mouse.y-gesture.origin.y)>(e.pointerType==='touch'?8:4))gesture.moved=true;
 if(gesture.moved){
   if(gesture.type==='orbit'){view.yaw-=dx*.0052;view.pitch+=dy*.0048;bound()}
   if(gesture.type==='pan'||gesture.type==='lookpan'){
     const scale=view.r*.955/innerHeight;
     pan(-dx*scale,dy*scale/Math.max(.4,Math.sin(view.pitch)));
   }
 }
 gesture.last=mouse;
});
canvas.addEventListener('pointerup',e=>{
 touches.delete(e.pointerId);
 if(pinch){if(touches.size<2)pinch=null;return}
 if(!gesture||gesture.pointerId!==e.pointerId)return;
 gestureKeys(e);const g=gesture,p=point2(e);cancelGesture();clearPreview();
 if(g.type==='orbit'||g.type==='lookpan'){
   if(studio)return;
   if(!g.moved){
     if(g.button===2){if(braceMoving>=0)cancelAnchor();else if(lineStart)clearLine();else cancelEdit()}
     else if(!editing){
       const hit=hitTest(p);
       if(hit.node){
         inspect(hit.node);
         if(lastTouch?.id===hit.node.id&&performance.now()-lastTouch.time<395)closeUp(hit.node);
         lastTouch={id:hit.node.id,time:performance.now()};
       }else{
         const click=groundAt(p);
         if(lastTouch?.id===0&&performance.now()-lastTouch.time<370&&Math.hypot(p.x-lastTouch.x,p.y-lastTouch.y)<12&&click){
           flyTo(click.clone().add(V(0,3,0)),clamp(view.r*.48,12,100),.68,view.yaw);
         }
         lastTouch={id:0,time:performance.now(),...p};selected=null;changeMode('look');
       }
     }
   }
   return;
 }
 if(g.type==='pan')return;
 if(inSupports()){
   if(p.x>$('studio').offsetWidth&&p.y>0&&p.y<innerHeight&&p.x<innerWidth)placeBrace(g,p);
   return;
 }
 if(p.x<0||p.y<0||p.x>innerWidth||p.y>innerHeight||document.elementFromPoint(p.x,p.y)?.closest('#editor,#dock,#nav,#finance,#top,#mini,#task,#routebar,#status,#buildShelf,#surveyPanel,#snapBox'))return;
 if(g.type==='line'){
   if(g.moved||lineStart){
     const end=positionForLine(p,true,g.start);
     if(!end){toast('Valitse päätepiste maastosta.',true);return}
     if(end.id&&end.id===lineStart?.id&&!g.moved){clearLine();return}
     commitLine(g.start,end);
   }else{
     if(!supports(g.start,cfg.v)){toast('Valitse ensin oikea jännitetaso.',true);return}
     const error=!g.start.id&&legalPoint(makeNew(g.start,s.next));
     if(error){toast(error,true);return}
     lineStart=g.start;hints();
   }
 }else if(g.type==='place'){
   if(mode==='survey'){if(!g.moved)surveyClick(p);return}
   if(mode==='stay'){placeBrace(g,p);return}
   if(mode==='move'){moveTo(groundSnap(groundAt(p)));return}
   const {point,insert,blocked}=placement(p);
   if(blocked){
     if(canConvert(blocked)){
       const kind=mode;openStudio(blocked);changePart('kind',kind);return;
     }
     toast(blocked.id?'Paikassa on jo pylväs.':'Johdon jännitetaso on eri.',true);return;
   }
   if(!point){toast('Valitse paikka maastosta.',true);return}
   const placed=placeOne(point,insert);
   if(placed&&!e.shiftKey){changeMode('look');inspect(placed)}
 }else if(!g.moved)erase(hitTest(p,true));
});
canvas.addEventListener('pointerleave',()=>{if(!gesture){clearPreview();mouse=null;if(mode==='survey'){hoverPoint=null;readSurvey()}}});
canvas.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);pinch=null;cancelGesture();clearPreview()});
canvas.addEventListener('wheel',e=>{
 if(tour)stopTour();
 e.preventDefault();gestureKeys(e);const p=point2(e);mouse=p;zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.049:.00136),-.52,.52)),p);previewDirty=true;
},{passive:false});
function toggleClean(){
 if($('hud').classList.contains('off')){$('hud').classList.remove('off');$('hiddenTip').hidden=true}
 else $('clean').click();
}
$('hiddenTip').onclick=toggleClean;
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(modal.open||partDialog.open)return;
 if(opening){
   if(e.target?.closest?.('button')&&(k==='enter'||k===' '))return;
   if(!e.repeat&&['enter',' ','escape','b'].includes(k)){
     e.preventDefault();$(k==='b'?'entryCatalog':'playGame').click();
   }
   return;
 }
 if(tour){
   e.preventDefault();if(e.repeat)return;
   if(k===' ')$('tourPause').click();else stopTour();
   return;
 }
 if(studio){
   if(k==='escape'&&inSupports()&&braceMoving>=0){cancelAnchor();return}
   if(e.target.matches('input[type=number],input[type=text]')&&k!=='escape')return;
   if(k==='k'&&!e.repeat){$('lightBtn').click();if(studio.photo)photoPanel();else if(studio.tab==='light')renderStudio();return}
   if(k==='escape'||k==='o'||k==='enter'){
     e.preventDefault();if(e.repeat)return;
     if(k==='escape'||k==='o'&&studio.photo)closeStudio();
     else if(k==='o')$('photoTune').click();
     else if(studio.photo)expose();else closeStudio(true);
   }else if(['w','a','s','d','q','e','shift'].includes(k)){keys.add(k);e.preventDefault()}
   return;
 }
 if(e.target.matches('input[type=number],input[type=text]')&&k!=='escape')return;
 gestureKeys(e);if(k==='alt'||k==='shift'){previewDirty=true;if(k==='alt')e.preventDefault()}
 if(e.ctrlKey||e.metaKey){
   if(k==='z'||k==='y'){e.preventDefault();undo(k==='y'||e.shiftKey)}return;
 }
 if(k==='tab'){e.preventDefault();if(!e.repeat)toggleClean();return}
 if(k==='escape'&&(!$('snapBox').hidden||!$('placeList').hidden||$('viewtools').classList.contains('expanded'))){hidePopups();return}
 if(k==='enter'&&mode==='survey'){e.preventDefault();if(!$('surveyDone').disabled)$('surveyDone').click();return}
 if(k==='backspace'&&mode==='survey'){e.preventDefault();$('surveyBack').click();return}
 if(k==='escape'&&braceMoving>=0){cancelGesture();cancelAnchor();return}
 if(k==='escape'){
   if($('hud').classList.contains('off'))toggleClean();else if(lineStart||gesture){cancelGesture();clearLine()}else cancelEdit();
   return;
 }
 if(e.target.matches('select,input')&&['arrowleft','arrowup','arrowright','arrowdown',' '].includes(k))return;
 if(['w','a','s','d','q','e','shift','arrowleft','arrowup','arrowright','arrowdown'].includes(k)){keys.add(k);e.preventDefault()}
 if(e.repeat)return;
 if(k===' '){e.preventDefault();setRate(rate?0:lastRate)}
 if('1234567'.includes(k)&&k.length===1)changeMode(['look','line','pole','tx','erase','switch','survey'][+k-1]);
 if(k==='r')rotateOption(e.shiftKey?-1:1);
 if(k==='b')catalog();
 if(k==='u')openStudio(lookup.get(selected));
 if(k==='o')$('cameraBtn').click();
 if(k==='l')startTour();
 if(k==='i')$('ruler').click();
 if(k==='n'&&!$('buildShelf').hidden)$('snapButton').click();
 if(k==='p')$('sectionBtn').click();
 if(k==='k')$('lightBtn').click();
 if(k==='t'&&lookup.get(selected)?.tx!=='tower'){
   openStudio(lookup.get(selected));if(studio&&studio.draft.tx!=='tower')chooseStudioTab('stay');
 }
 if(k==='j')goToDialog();
 if(k==='home')mapGo(0,0);
 if(k==='c'&&!editing)cloneNode(lookup.get(selected));
 if(k==='v')$('layers').click();
 if(k==='enter'&&lineStart)clearLine();
 if(k==='enter'&&editing&&e.target===canvas&&!$('apply').disabled)$('apply').click();
 if(k==='f')closeUp();
 if(k==='g')overview();
 if(k==='m')mini();
 if(k==='h')help();
 if(k==='y')ledger();
 if(k==='x')openParts();
 if(k==='+'||k==='=')zoom(.74);
 if(k==='-')zoom(1.35);
});
window.addEventListener('keyup',e=>{
 keys.delete(e.key.toLowerCase());gestureKeys(e);previewDirty=true;
 if(e.key==='Alt')e.preventDefault();
});
window.addEventListener('blur',()=>{
 keys.clear();touches.clear();pinch=null;precise=angleLock=false;velocity.set(0,0,0);
 cancelGesture();clearPreview();save();
});
window.addEventListener('pagehide',save);
window.addEventListener('resize',()=>{$('task').hidden=false;hints()});
// The menu uses the actual save as its background without changing the saved
// camera, advancing the contract clock or editing any piece of the grid.
function introCamera(dt){
 const shot=opening;
 if(!reducedMotion())shot.t+=dt;
 const move=1-Math.exp(-shot.t/5);
 const sway=Math.sin(shot.t*.14);
 const width=innerWidth,heightPx=innerHeight,portrait=width<heightPx*.94;
 const yaw=shot.yaw+.37+.29*move+sway*.09;
 const r=(shot.wide?14.8:6.95)+(1-move)*2.65;
 const pitch=-.07+.19*move+sway*.044;
 Object.assign(view,{x:shot.x,z:shot.z,lift:shot.lift-.6*move,yaw,pitch,r});
 camera.setViewOffset(width,heightPx,portrait?-.09*width:-.202*width,portrait?.208*heightPx:.045*heightPx,width,heightPx);
 setCam();
}
function beginIntro(){
 if(opening)return;
 const node=lookup.get(3)||s.nodes[0],p=parts.get(node.id);
 const aim=node.v===.23?p.lv:p.hv[1];
 opening={from:{...(flight?.to||view)},x:node.x,z:node.z,yaw:node.yaw||0,lift:aim.y-height(node.x,node.z)-.59,
   wide:node.kind!=='pole'||node.v===45,t:0};
 startView();keys.clear();setDaylight('dusk',true);
 $('introMap').textContent=WORLD_SEED;
 $('introDay').textContent='Päivä '+s.day;
 $('entryMode').textContent=(s.sandbox?'Vapaa rakentaminen':'Urakka')+'   /   '+(slot+1);
 $('introData').textContent='P–'+num(node.id)+'   /   '+volts(node.v)+'   /   '+(node.v===.23?'AMKA':armName[node.arm]||title(node));
 $('entryLabel').textContent=loadedGame?'Jatka peliä':'Aloita peli';
 $('hud').inert=true;$('hud').classList.add('atTitle');canvas.inert=true;
 $('intro').hidden=false;
 $('playGame').onclick=()=>enterGame();
 $('entryCatalog').onclick=()=>enterGame('catalog');
 $('entryOptions').onclick=()=>enterGame('settings');
 $('introSound').onclick=()=>{mixer.toggle();mixer.arm()};
 introCamera(0);
}
function enterGame(next){
 if(!opening)return;
 const {from}=opening;opening=null;last=0;
 Object.assign(view,from);camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;
 setCam();setDaylight(lightKey,reducedMotion()||!!next);
 $('intro').hidden=true;$('hud').classList.remove('atTitle');
 $('hud').inert=false;canvas.inert=false;canvas.focus({preventScroll:true});
 if(next==='catalog')catalog();
 else if(next==='settings')settings();
}
let last=0,previewStamp=0,ready=false;
function frame(now){
 const dt=last?Math.min(.08,(now-last)/1000):0;last=now;
 if(document.hidden||modal.open||partDialog.open){
   mixer.step(now,false);
   requestAnimationFrame(frame);return;
 }
 {
   if(!opening&&document.hasFocus()&&!studio)s.elapsed+=dt*rate;
   if(!opening&&s.elapsed>=40){
     s.elapsed-=40;s.day++;
     if(!s.sandbox){const profit=Math.max(-s.cash,daily);s.cash+=profit;s.earned=(s.earned||0)+profit}
     counters();save();
   }
   if(opening)introCamera(dt);else updateCamera(dt);
   stepDaylight(dt);stepConstruction(now);streetLights.tick(dt);
   traffic.tick(dt,studio||(opening&&reducedMotion())?0:rate);
   updateLand(view.x,view.z,view.r);refreshHouses(view.x,view.z);
   sky.material.uniforms.wind.value=(sky.material.uniforms.wind.value+dt*.000028)%1;
   if(previewDirty&&now-previewStamp>16){refreshPreview();previewStamp=now}
   mixer.step(now,!!(mode==='line'&&mouse&&document.hasFocus()&&
     (gesture?gesture.type==='line'&&gesture.moved:lineStart&&profileDraft)));
   if(!opening){drawMap();markers();drawBraces();instrumentFrame(now);if(studio)phaseHandles()}
   for(const {root} of parts.values()){
     const near=camera.position.distanceToSquared(root.position)<Math.pow((quality==='fast'?17:quality==='ultra'?40:28)*Math.max(1,camera.zoom*51/camera.fov),2);
     if(near!==root.userData.near){
       root.userData.near=near;
       for(const mesh of root.children)if(mesh.userData.level)mesh.visible=near===(mesh.userData.level===1);
       renderer.shadowMap.needsUpdate=true;
     }
   }
   for(const g of spans.values()){
     if(g.children.length%4!==0)continue;
     const near=camera.position.distanceToSquared(g.children[0].geometry.boundingSphere?.center||V())<75*75;
     for(let i=1;i<g.children.length;i++)if(i%4)g.children[i].visible=near;
   }
 }
 renderLandscape();
 if(!ready){$('boot').classList.add('loaded');setTimeout(()=>{$('boot').hidden=true;$('boot').classList.remove('loaded')},360);ready=true}
 requestAnimationFrame(frame);
}
rebuild();setRate(1);changeMode('look');
if(s.cameraView&&Object.keys(view).every(k=>Number.isFinite(s.cameraView[k]))){
 Object.assign(view,s.cameraView);bound();
}else if(parts.has(3)&&s.nodes.find(n=>n.id===3)?.z===0){
 const n=lookup.get(3);view.x=n.x;view.z=n.z;
 if(n.real){view.yaw=.5;view.lift=8.84;view.r=10.6;view.pitch=-.065}
}else overview();
setCam();
beginIntro();saveReady=true;
requestAnimationFrame(frame);

