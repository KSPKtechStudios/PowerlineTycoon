// Plan coordinates: east = +X, north = -Z. Display bearings clockwise from north.
const snapDefaults={post:true,wire:true,mid:true,straight:true,square:false,road:false,grid:0,angle:0,length:0};
let snap={...snapDefaults},surveyType='line',surveyPoints=[],hoverPoint=null,fixedSpan=null,surveyFixed=false,workPoint=null;
const snapNames={post:'Pylväät',wire:'Johdot',mid:'Jänteen keskipiste',straight:'Suora jatko',square:'Kohtisuora',road:'Tien vieri · 6 m'};
try{const stored=JSON.parse(localStorage.getItem('linjamaa.snap'));if(stored)for(const k in snap)if(typeof stored[k]===typeof snap[k])snap[k]=stored[k]}catch{}
function rememberSnap(){
 try{localStorage.setItem('linjamaa.snap',JSON.stringify(snap))}catch{}
 previewDirty=true;
}
function fillSnaps(){
 $('snapList').innerHTML=Object.entries(snapNames).map(([k,name])=>'<label><input type="checkbox" data-snap="'+k+'" '+(snap[k]?'checked':'')+'>'+name+'</label>').join('');
 const boxes=$$('[data-snap]');
 function syncMid(){
   const box=boxes.find(b=>b.dataset.snap==='mid');
   if(box){box.disabled=!snap.wire;box.parentNode.style.opacity=snap.wire?'1':'.5'}
 }
 for(const b of boxes)b.onchange=()=>{snap[b.dataset.snap]=b.checked;syncMid();rememberSnap()};
 syncMid();
 for(const key of ['Grid','Length','Angle']){
   const el=$('snap'+key),k=key.toLowerCase();el.value=String(snap[k]);
   el.onchange=()=>{snap[k]=+el.value;rememberSnap()};
 }
}
fillSnaps();
$('snapReset').onclick=()=>{snap={...snapDefaults};fillSnaps();rememberSnap()};
$('snapButton').onclick=()=>{$('snapBox').hidden=!$('snapBox').hidden;$('snapButton').classList.toggle('on',!$('snapBox').hidden)};
$('snapClose').onclick=()=>{$('snapBox').hidden=true;$('snapButton').classList.remove('on')};
const viewLabels={views:'Sulje',zoomIn:'Lähennä',zoomOut:'Loitonna',focus:'Lähikuva',aerial:'Yleiskuva',cameraBtn:'Kuvaustila',tour:'Linjalento',ruler:'Mittaviivat',sectionBtn:'Profiili',layers:'Verkon tila',mapBtn:'Kartta',clean:'Piilota valikot'};
for(const b of $$('#viewtools button')){
 b.dataset.label=viewLabels[b.id];
 b.setAttribute('aria-label',b.title);
}
function hidePopups(){
 $('placeList').hidden=true;$('placeMenu').classList.remove('expanded');
 $('viewtools').classList.remove('expanded');$('snapClose').click();
}
$('placeMenu').onclick=()=>{
 const open=$('placeList').hidden;hidePopups();$('placeList').hidden=!open;$('placeMenu').classList.toggle('expanded',open);
};
$('views').onclick=()=>{$('viewtools').classList.toggle('expanded')};
function toolPanels(){
 const survey=mode==='survey';
 $('surveyPanel').hidden=!survey;
 $('buildShelf').hidden=editing||!['survey','line','pole','tx','switch','move'].includes(mode)||survey&&surveyType==='wire';
 $('setVector').hidden=!(mode==='line'&&lineStart||survey&&surveyPoints.length&&!surveyFixed);
 $('placeMenu').classList.toggle('chosen',['pole','tx','switch','stay'].includes(mode));
 $('placeMenu').title=$('placeMenu').classList.contains('chosen')?toolNames[mode]+' · Vaihda rakennetta':'Sijoita rakenne';
 $('hud').classList.toggle('hasShelf',!$('buildShelf').hidden);
 $('hud').classList.toggle('panelOpen',!$('editor').hidden||survey);
}
function bearings(a,b){return (Math.atan2(b.x-a.x,a.z-b.z)*180/PI+360)%360}
function projected(a,deg,d){
 const phi=deg*PI/180;
 return {x:a.x+Math.sin(phi)*d,z:a.z-Math.cos(phi)*d};
}
function groundSnap(p,origin=null,ref=null){
 if(!p||precise)return p;
 let x=p.x,z=p.z,label='';
 if(snap.grid>0){x=Math.round(x/snap.grid)*snap.grid;z=Math.round(z/snap.grid)*snap.grid;label='Ruudukko '+snap.grid+' m'}
 if(snap.road){
   const dx=nearRoad(x,z);
   if(Math.abs(Math.abs(dx)-6)<Math.min(4,1+view.r*.018)){x+=Math.sign(dx||1)*6-dx;label='Tien vieri'}
 }
 if(origin){
   const q={x,z},angle=bearings(origin,q),inc=angleLock?(snap.angle||15):snap.angle;
   let d=dist(q,origin),bearing=angle;
   const step=snap.length===-1?cfg.span:snap.length;
   if(inc){bearing=Math.round(angle/inc)*inc;label='Suunta '+bearing%360+'°'}
   else if(ref){
     const dir=bearings(ref,origin);
     for(const a of [0,90,-90]){
       if(a?!snap.square:!snap.straight)continue;
       if(Math.abs(wrapRad((angle-dir-a)*PI/180))<.063){
         bearing=dir+a;label=a?'Kohtisuora':'Suora jatko';break;
       }
     }
   }
   if(step>0){d=Math.max(step,Math.round(d/step)*step);label=(label?label+' · ':'')+metric(d,0)}
   if(bearing!==angle||step>0)({x,z}=projected(origin,bearing,d));
 }
 return {x,z,y:height(x,z),snap:label};
}
function adjustHit(p,farm=false){
 if(precise)return {};
 const hit=hitTest(p,snap.wire,farm&&snap.post,snap.post);
 if(hit.edge&&snap.mid&&Math.abs(hit.t-.5)<=.07){hit.t=.5;hit.mid=true}
 return hit;
}
function surveyAt(p){
 const hit=adjustHit(p);
 if(hit.node)return {x:hit.node.x,z:hit.node.z,snap:'P–'+num(hit.node.id)};
 if(hit.edge){
   const a=lookup.get(hit.edge.a),b=lookup.get(hit.edge.b);
   return {x:mix(a.x,b.x,hit.t),z:mix(a.z,b.z,hit.t),snap:hit.mid?'Jänteen keskipiste':'Johtolinja'};
 }
 return groundSnap(groundAt(p),surveyPoints.at(-1),surveyPoints.at(-2));
}
function spanMetrics(e){
 const pairs=spansBetween(visualOf(lookup.get(e.a)),visualOf(lookup.get(e.b)),e.v,e.runs);
 let lowest=null,sag=0,length=0;
 for(const [a,b] of pairs){
   const line=hanging(a,b,e.v,128);
   sag=Math.max(sag,(a.y+b.y)*.5-line[64].y);
   line.forEach((v,i)=>{
     if(i)length+=v.distanceTo(line[i-1]);
     const ground=height(v.x,v.z),gap=v.y-ground;
     if(!lowest||gap<lowest.gap)lowest={pos:v,ground,gap};
   });
 }
 return {lowest,length,sag,pairs,e};
}
function surveyStats(points,area){
 let length=0,space=0,delta=0;
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   length+=dist(a,b);delta+=height(b.x,b.z)-height(a.x,a.z);
   space+=(a.x-points[0].x)*(b.z-points[0].z)-(a.z-points[0].z)*(b.x-points[0].x);
 }
 const last=points.at(-1),prev=points.at(-2);
 if(area&&points.length>2)length+=dist(points[0],last);
 return {length,area:Math.abs(space)/2,delta,bearing:prev?bearings(prev,last):0};
}
function readSurvey(){
 const area=surveyType==='area',wire=surveyType==='wire';
 const points=hoverPoint?[...surveyPoints,hoverPoint]:surveyPoints,tail=points.at(-1);
 let html;
 if(wire){
   if(fixedSpan){
     const {e,sag,lowest,length,pairs}=fixedSpan;
     html='<b>'+volts(e.v)+' · '+(e.v===.23?'AMKA':e.pas?'PAS':'Paljas avojohto')+'</b>'+specTable([['Jänneväli',metric(e.length)],['Riippuma',metric(sag)],['Pienin maavara¹',metric(lowest.gap)],['Johdinpituus yhteensä',metric(length)],['Johtimia / nippuja',pairs.length]])+'<p>¹ Arvio pelin maastosta, 129 mittapistettä johdinta kohti.</p>';
   }else html='<p>Napsauta johdinta mitataksesi jänteen riippuman ja pienimmän maavaran.</p>';
 }else{
   const data=surveyStats(points,area);
   html=(area&&points.length>=3?'<strong>'+decimal(data.area,1)+' m²</strong>':points.length>1?'<strong>'+metric(data.length)+'</strong>':'')+
    (tail?specTable([area&&points.length>=3&&['Piiri',metric(data.length)],points.length>1&&['Viimeinen osuus',metric(dist(tail,points.at(-2)))],points.length>1&&['Suunta',decimal(data.bearing,1)+'°'],['Korkeusero',metric(data.delta)],['Itä / pohjoinen',decimal(tail.x,1)+' / '+decimal(-tail.z,1)] ]):'')+
    '<p>'+(surveyFixed?'Aloita uusi mittaus napsauttamalla.':area?'Valitse vähintään kolme kulmaa ja paina Valmis.':'Lisää pisteitä napsauttamalla. Enter päättää mittauksen.')+'</p>';
 }
 if($('surveyStats').innerHTML!==html)$('surveyStats').innerHTML=html;
 $('surveyDone').hidden=wire;$('surveyDone').disabled=surveyFixed||surveyPoints.length<(area?3:2);
 $('surveyBack').hidden=wire;$('surveyBack').disabled=!surveyPoints.length;toolPanels();
}
function resetSurvey(){
 surveyPoints=[];workPoint=hoverPoint=fixedSpan=null;surveyFixed=false;
 if(mode==='survey')readSurvey();
}
function surveyClick(p){
 if(surveyType==='wire'){
   const e=hitTest(p,true,false,false).edge;
   if(!e){toast('Napsauta johdinta pylväiden välistä.');return}
   fixedSpan=spanMetrics(e);
 }else{
   if(surveyFixed)resetSurvey();
   const v=surveyAt(p);if(!v)return;
   if(surveyPoints.length&&dist(surveyPoints.at(-1),v)<.02)return;
   if(surveyType==='area'&&surveyPoints.length>=3&&dist(surveyPoints[0],v)<Math.max(.15,.009*view.r))surveyFixed=true;
   else surveyPoints.push(v);
   hoverPoint=null;
 }
 readSurvey();
}
function surveyHover(p){
 if(surveyType==='wire'){hoverWire=hitTest(p,true,false,false).edge;if(hoverWire)measure(p,'Mittaa jänne · '+metres(hoverWire.length));return}
 if(surveyFixed)return;
 hoverPoint=surveyAt(p);
 if(hoverPoint&&surveyPoints.length&&dist(hoverPoint,surveyPoints.at(-1))<.02)hoverPoint=null;
 workPoint=hoverPoint;
 if(hoverPoint?.snap)measure(p,hoverPoint.snap);
 readSurvey();
}
for(const b of $$('[data-survey]'))b.onclick=()=>{
 surveyType=b.dataset.survey;for(const x of $$('[data-survey]'))x.classList.toggle('sel',x===b);
 resetSurvey();hidePopups();
};
$('surveyClose').onclick=()=>changeMode('look');
$('surveyClear').onclick=resetSurvey;
$('surveyDone').onclick=()=>{surveyFixed=true;workPoint=hoverPoint=null;readSurvey()};
$('surveyBack').onclick=()=>{surveyPoints.pop();workPoint=hoverPoint=null;surveyFixed=false;readSurvey()};
$('setVector').onclick=()=>{
 const isLine=mode==='line',start=isLine?lineStart:surveyPoints.at(-1);
 if(!start)return;
 dialog('Syötä mitat','<p>Suunta mitataan pohjoisesta myötäpäivään. Itä on 90°.</p>'+
 '<label class="keyrow">Pituus (m)<input id="vectorD" type="number" step="0.1" value="'+cfg.span+'"></label>'+
 '<label class="keyrow">Suunta (°)<input id="vectorA" type="number" step="0.1" value="90"></label>'+
 '<div id="vecQuote"></div><button id="vectorApply" class="primary full">'+(isLine?'Rakenna osuus':'Lisää mittapiste')+'</button>');
 function recalc(){
   const d=$('vectorD').valueAsNumber,a=$('vectorA').valueAsNumber;
   const end=projected(start,a,d);
   const problem=!Number.isFinite(a)?'Anna suunta asteina.':!Number.isFinite(d)||d<.1||d>1600?'Anna pituus väliltä 0,1–1 600 m.':'';
   const plan=problem||!isLine?{}:design(start,end);
   $('vecQuote').textContent=problem||plan.error||'I '+metric(end.x)+'    P '+metric(-end.z)+(isLine&&!s.sandbox?'   ·   '+euros(plan.cost):'');
   $('vectorApply').disabled=!!(problem||plan.error);return end;
 }
 $('vectorD').oninput=$('vectorA').oninput=recalc;recalc();
 $('vectorApply').onclick=()=>{const end=recalc();if($('vectorApply').disabled)return;
   modal.close();
   if(isLine)commitLine(start,end);else{surveyPoints.push(end);hoverPoint=null;readSurvey()}
 };
};
function sketchSurvey(g){
 const area=surveyType==='area';
 const ground=p=>V(p.x,height(p.x,p.z)+.09,p.z);
 function mark(p,label){
   if(!p)return;
   g.fillStyle='#ffbc63';g.fillRect(p.x-4,p.y-4,8,8);
   if(!label)return;
   const w=g.measureText(label).width+14;
   g.fillStyle='#0a1a26f2';g.fillRect(p.x-w/2,p.y-29,w,21);
   g.fillStyle='#ffe0b0';g.fillText(label,p.x,p.y-14);
 }
 function path(pts,close=false){
   const qs=pts.map(to2);if(!qs.length||qs.some(p=>!p))return;
   g.beginPath();for(const a of qs)g.lineTo(a.x,a.y);
   if(close){g.closePath();g.fillStyle='#52dbca40';g.fill()}
   g.lineWidth=4;g.strokeStyle='#0b1c2aaf';g.stroke();g.lineWidth=2;g.strokeStyle='#93f1df';g.stroke();
 }
 g.save();g.font='600 12px Consolas, monospace';g.textAlign='center';
 if(fixedSpan){
   const {pos,ground:y,gap}=fixedSpan.lowest;
   for(const [a,b] of fixedSpan.pairs)path(hanging(a,b,fixedSpan.e.v,32));
   path([pos,V(pos.x,y,pos.z)]);mark(to2(pos),metric(gap));
 }else{
   const pts=hoverPoint?[...surveyPoints,hoverPoint]:surveyPoints;
   path(pts.map(ground),area&&pts.length>=3);
   pts.forEach((p,i)=>mark(to2(ground(p)),i?metric(dist(pts[i-1],p)):'A'));
 }
 g.restore();
}
function drawSnapGuide(g,p){
 if(!p.snap&&!p.id)return;
 const ground=(x,z)=>to2(V(x,height(x,z)+.12,z));
 const target=p.id?to2(topPoint(p)):ground(p.x,p.z);
 if(!target)return;
 g.save();
 if(snap.grid>0&&p.snap?.startsWith('Ruudukko')){
   const step=snap.grid,ax=Math.round(p.x/step)*step,az=Math.round(p.z/step)*step;
   const cell=ground(ax+step,az);
   if(cell&&Math.hypot(cell.x-target.x,cell.y-target.y)>6){
     g.beginPath();
     for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
       if(i*i+j*j>18)continue;
       const q=ground(ax+i*step,az+j*step);if(!q)continue;
       g.rect(q.x-1.25,q.y-1.25,2.5,2.5);
     }
     g.lineWidth=2;g.strokeStyle='#102331a6';g.stroke();g.fillStyle='#edfffed9';g.fill();
   }
 }
 g.translate(target.x,target.y);
 g.beginPath();
 for(let i=0;i<4;i++){
   g.moveTo(4,10);g.lineTo(10,10);g.lineTo(10,4);g.rotate(PI/2);
 }
 g.lineWidth=4;g.strokeStyle='#0c1926db';g.stroke();
 g.lineWidth=2;g.strokeStyle='#ffbe66';g.stroke();
 g.restore();
}
