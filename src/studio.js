// In-world workbench. Keep the saved network intact until the quote is accepted.
let studio=null;
const copyDraft=n=>JSON.parse(JSON.stringify(n));
// The labels follow the actual, projected wire seats on the current draft.
function phaseHandles(){
 const st=studio;
 $('handles').hidden=!st||st.tab!=='pins'||st.photo||['strain','suspension'].includes(st.draft.arm);
 if($('handles').hidden)return;
 for(let i=0;i<3;i++){
   const a=to2(st.visual.hv[i]),button=$('grip'+i);
   button.hidden=!a||a.x<$('studio').offsetWidth+18||a.y<53||a.y>innerHeight+20;
   if(a)button.style.transform='translate('+(a.x-21)+'px,'+(a.y-50)+'px)';
   button.classList.toggle('picked',st.phase===i);
 }
}
for(let i=0;i<3;i++){
 const button=$('grip'+i);button.title='L'+(i+1)+' · Tarkastele tai vedä korkeutta';
 let drag;
 button.onpointerdown=e=>{
   if(!studio)return;
   e.preventDefault();button.setPointerCapture(e.pointerId);startView();
   const a=studio.visual.hv[i],b=to2(a),p=to2(a.clone().add(V(0,.1)));
   drag={y:e.clientY,start:studio.draft.mods?.offsets?.[i]||0,px:Math.max(4,b.y-(p?.y??b.y)),moved:false};
 };
 button.onpointermove=e=>{
   if(!studio||!drag)return;
   const d=drag.y-e.clientY;if(!drag.moved&&Math.abs(d)<4)return;
   const n=studio.draft;
   if(!drag.moved){drag.moved=true;studio.phase=i;modular(n);renderStudio()}
   const mm=clamp(Math.round((drag.start*1000+d*100/drag.px)/5)*5,0,200);
   n.mods.offsets=[0,1,2].map(j=>i===j?mm/1000:n.mods.offsets?.[j]||0);
   $('offset').value=mm;$('offsetVal').textContent=mm+' mm';studio.pending=true;
 };
 button.onpointerup=()=>{if(drag&&studio){flushStudio();if(!drag.moved)changePart('phase',String(i))}drag=null};
 button.onlostpointercapture=()=>drag=null;
}
const cameraLooks={natural:['Luonnollinen',''],film:['Filmi','contrast(1.13) saturate(.83) sepia(.17)'],silver:['Hopea','grayscale(1) contrast(1.18)'],cold:['Viileä','saturate(.8) hue-rotate(11deg) contrast(1.1)']};
const studioTabs={body:'Runko',arm:'Orsi',pins:'Eristimet',stay:'Tuenta'};
function openStudio(n,photo=false){
 if(studio)return;
 if(!n||!parts.has(n.id))n=s.nodes.slice().sort((a,b)=>dist(a,view)-dist(b,view))[0];
 if(!n)return;
 const from={...view};
 changeMode('look');startView();keys.clear();selected=n.id;
 const draft=copyDraft(n);
 studio={n,draft,from,tab:'body',phase:-1,photo,direct:photo,visual:parts.get(n.id),wires:[],aspect:16/9,lens:36,roll:0,look:'film',ev:0,grid:true,spin:0,dirty:false};
 $('hud').classList.add('inStudio');$('studio').hidden=$('studioRead').hidden=false;
 renderStudio();if(!photo)focusStudio('whole');
}
function photoPanel(){
 const st=studio;
 $('studioTabs').innerHTML=studioChoices('aspect',{'1.7777777777777777':'16∶9','2.39':'2.39∶1','1':'1∶1','0.8':'4∶5'},st.aspect);
 $('studioBody').innerHTML='<h3>Objektiivi</h3>'+studioSlider('lens','Polttoväli',st.lens,18,135,1,' mm')+
 studioSlider('roll','Kallistus',st.roll,-30,30,1,'°')+studioSlider('ev','Valotus',st.ev,-2,2,.1,' EV')+
 '<h3>Valo</h3>'+studioChoices('sun',lightNames,lightKey)+'<h3>Värimäärittely</h3>'+studioChoices('look',Object.fromEntries(Object.entries(cameraLooks).map(([k,a])=>[k,a[0]])),st.look)+
 studioSlider('spin','Kierto',st.spin,-15,15,1,' °/s')+
 '<label class="row"><input type="checkbox" id="thirds" '+(st.grid?'checked':'')+'> Kolmannesruudukko</label>';
 $('studioFoot').innerHTML='<div class="row"><button id="leaveCamera" class="plain grow">'+(st.direct?'Sulje':'Takaisin pajaan')+'</button><button class="plain grow" id="photoFocus">Keskitä</button></div><button class="primary full" id="shoot">'+icon('camera')+' Tallenna 4K PNG</button>';
 for(const b of $$('[data-part]'))b.onclick=()=>{
   const {part,value}=b.dataset;
   if(part==='sun')lighting(value);
   else st[part]=part==='aspect'?+value:value;
   photoPanel();
 };
 $('thirds').onchange=e=>st.grid=e.target.checked;
 $('leaveCamera').onclick=()=>closeStudio();
 $('photoFocus').onclick=()=>{focusStudio('arm');photoPanel()};
 $('shoot').onclick=expose;
 for(const [k,u] of [['roll','°'],['ev',' EV'],['lens',' mm'],['spin',' °/s']])dial(k,v=>st[k]=v,u);
}
function studioFrame(dt){
 const st=studio;if(!st)return;
 flushStudio();
 const w=innerWidth,h=innerHeight,left=$('studio').offsetWidth||310;
 if(st.photo){
   const cw=Math.max(2,Math.min(w-left-32,(h-70)*st.aspect)),ch=cw/st.aspect;
   st.crop={x:(w+left-cw)/2,y:(h-ch)/2,w:cw,h:ch};
   const mask=$('reticle');
   Object.assign(mask.style,{left:st.crop.x+'px',top:st.crop.y+'px',width:cw+'px',height:ch+'px'});
   mask.classList.toggle('grid',st.grid);
   st.filter='brightness('+Math.pow(2,st.ev)+') '+cameraLooks[st.look][1];canvas.style.filter=st.filter;
   if(!flight&&!gesture)view.yaw+=dt*st.spin*PI/180;
   camera.fov=360/PI*Math.atan(18*h/(cw*st.lens));
 }else camera.fov=51;
 camera.setViewOffset(w,h,-left/2,0,w,h);
 $('studioRead').textContent=(st.photo?st.lens+' mm    /    '+st.aspect.toFixed(2)+'∶1':'P–'+num(st.n.id)+'    /    '+studioTabs[st.tab])+'     ·     '+view.r.toFixed(2).replace('.',',')+' m     ·     Vedä kiertääksesi   /   Rulla zoomaa   /   Q E korkeus';
}
function expose(){
 const st=studio;if(!st?.photo)return;
 studioFrame(0);setCam();
 const {w,h}=st.crop;
 const out=document.createElement('canvas'),g=out.getContext('2d');
 [out.width,out.height]=imageSize(w,h,true);
 // Render only the selected frustum. No UI, letterbox or grid enters the saved frame.
 try{
   renderer.setPixelRatio(1);renderer.setSize(out.width,out.height,false);setShadows(true);refreshShadows(aimPoint(),view.r,true);
   camera.clearViewOffset();camera.aspect=w/h;camera.fov=360/PI*Math.atan(18*h/(w*st.lens));camera.updateProjectionMatrix();
   renderLandscape(true);g.filter=st.filter;g.drawImage(canvas,0,0,out.width,out.height);
   const id=num(st.n.id);
   out.toBlob(blob=>{
     if(!blob)return toast('Kuvan tallennus epäonnistui.',true);
     const url=URL.createObjectURL(blob),a=document.createElement('a');
     a.href=url;a.download='Linjamaa-P'+id+'-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
   },'image/png');
   $('reticle').animate?.([{opacity:0},{opacity:1}],{duration:280});
   toast('PNG   /   '+out.width+' × '+out.height);
 }finally{resize();studioFrame(0);setCam();renderLandscape()}
}
$('cameraBtn').onclick=()=>openStudio(lookup.get(selected),true);
function compareStudio(original){
 const st=studio;if(!st?.modified)return;
 st.visual.root.visible=!original;parts.get(st.n.id).root.visible=original;
 st.wires.forEach(g=>g.visible=!original);
 for(const e of adj(st.n.id))spans.get(edgeKey(e)).visible=original;
 renderer.shadowMap.needsUpdate=true;
}
function clearStudioPreview(){
 const st=studio;if(!st.modified)return;
 compareStudio(true);freeGroup(st.visual.root);st.wires.forEach(freeGroup);st.wires=[];st.modified=false;
}
function quote(){
 const {draft,n}=studio;
 return s.sandbox?0:Math.max(150,costOf(draft)-costOf(n)+150);
}
function rebuildStudio(){
 const st=studio,n=st.draft;clearStudioPreview();
 st.dirty=JSON.stringify(n)!==JSON.stringify(st.n);
 if(st.dirty){
   const obj=makeVisual(n);st.visual=obj;scene.add(obj.root);st.modified=true;
   for(const e of adj(n.id)){
     const a=e.a===n.id?obj:visualOf(lookup.get(e.a)),b=e.b===n.id?obj:visualOf(lookup.get(e.b));
     st.wires.push(wireMesh(a,b,e.v,e.pas));
   }
   compareStudio(false);
 }else st.visual=parts.get(n.id);
 updateQuote();
}
function updateQuote(){
 if($('studioData')?.open)$('studioSpecs').innerHTML=describeModel(studio.draft,studio.visual.root).table;
 const b=$('acceptTune');if(!b)return;
 b.disabled=!studio.dirty;
 b.textContent=studio.dirty?'Asenna'+(quote()?'   −'+euros(quote()):''):'Ei muutoksia';
 $('compareTune').disabled=!studio.dirty;
}
function closeStudio(commit=false){
 flushStudio();
 const st=studio;
 if(st.photo&&!st.direct){st.photo=false;st.spin=0;renderStudio();return}
 if(commit){
   if(!st.dirty)return;
   if(st.n.tx!==st.draft.tx){
     const reason=legalPoint(st.draft);if(reason)return toast(reason,true);
   }
   if(!affordable(quote()))return toast('Kassa ei riitä muutokseen.',true);
   memo();pay(quote());Object.assign(st.n,st.draft);
 }
 clearStudioPreview();studio=null;
 $('handles').hidden=$('studio').hidden=$('reticle').hidden=$('studioRead').hidden=true;$('hud').classList.remove('inStudio');
 camera.clearViewOffset();camera.fov=51;canvas.style.filter='';resize();startView();
 if(commit){rebuild(true);sound('build');toast('P–'+num(st.n.id)+'  ·  Osat asennettu')}
 if(!st.direct){
   inspect(st.n);
   const v=st.from;flyTo(V(v.x,height(v.x,v.z)+v.lift,v.z),v.r,v.pitch,v.yaw);
 }
}
$('studioExit').onclick=()=>closeStudio();
function focusStudio(tab){
 const st=studio,{draft:n,visual:v}=st;
 const anchor=n.v===.23?v.lv:v.hv[1],origin=v.root.position;
 let p=anchor.clone(),radius=6,pitch=.06,yaw=n.yaw+.44;
 st.spin=0;
 if(tab==='whole'||tab==='body'){
   const h=p.y-origin.y;p.lerp(origin,.51);radius=(h+1.4)*1.32;pitch=.03;
 }else if(tab==='arm'||tab==='pins'&&st.phase===-1){
   p.lerp(v.hv[0].clone().lerp(v.hv[2],.5),.55);p.y-=.3;
   radius=Math.max(3.1,v.hv[0].distanceTo(v.hv[2])*1.23);pitch=.18;yaw=n.yaw+.34;
 }else if(tab==='pins'){
   p.copy(v.hv[st.phase<0?1:st.phase]);p.y-=.06;radius=n.arm==='strain'||n.arm==='suspension'?1.37:.72;pitch=.12;
   yaw=n.yaw+(st.phase===0?-1.07:1.07);
 }else if(tab==='stay'){
   const a=supportList(n).find(a=>a.type==='wire')||supportList(n)[0];
   if(!a){p.lerp(origin,.4);radius=14}
   else{
     const base=V(n.x+a.dx,height(n.x+a.dx,n.z+a.dz),n.z+a.dz);
     p=base.lerp(origin.clone().add(V((a.leg||0)*.99,a.lift,0).applyAxisAngle(UP,n.yaw)),n.mods?.eggPos??.5);
     radius=a.type==='wire'?1.46:8;yaw=Math.atan2(a.dx,a.dz)+1.4;
   }
 }
 const aspect=Math.max(.24,(innerWidth-$('studio').offsetWidth)/innerHeight||1);
 flyTo(p,radius*Math.max(1,.92/aspect),pitch,yaw);
}
function studioSlider(id,name,value,min,max,step,unit,display=x=>String(+x.toFixed(2)).replace('.',',')){
 return '<label class="dial"><span>'+name+'</span><output id="'+id+'Val">'+display(value)+unit+'</output><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
}
function dial(id,fn,unit){
 const el=$(id);if(!el)return;
 el.oninput=()=>{const v=+el.value;$(id+'Val').textContent=String(v).replace('.',',')+unit;fn(v)};
}
function studioChoices(key,items,value){
 return '<div class="choices">'+Object.entries(items).map(([v,name])=>{
   const n=studio.draft;
   let pic='';
   if(key==='arm')pic=portrait({...n,real:null,arm:v,mods:{...n.mods,spacing:0}});
   if(key==='ins')pic=portrait({...n,real:null,arm:'steel',ins:v,mods:{...n.mods,pins:undefined}},'pin');
   return '<button data-part="'+key+'" data-value="'+v+'" class="'+(String(value)===v?'picked ':'')+(pic?'visualOption':'')+'">'+(pic?'<span class="sample">'+pic+'</span>':'')+name+'</button>';
 }).join('')+'</div>';
}
function renderStudio(){
 const st=studio,n=st.draft,m=n.mods||{},tab=st.tab,single=n.kind==='pole'&&['wood','concrete'].includes(n.pole);
 const am=n.v===.23,tower=n.tx==='tower',wood=n.pole!=='concrete'&&n.pole!=='a',chain=['strain','suspension','branch'].includes(n.arm);
 const box=$('studioBody'),tabs=$('studioTabs'),foot=$('studioFoot');
 $('reticle').hidden=!st.photo;canvas.style.filter='';
 $('studioNo').textContent='P–'+num(n.id)+'    /    '+volts(n.v);
 $('studioHeading').textContent=st.photo?'Kuvaustila':'Pylväspaja';
 if(st.photo){photoPanel();return}
 const cat={...studioTabs};if(am){delete cat.arm;delete cat.pins}if(tower){delete cat.stay;delete cat.arm}
 tabs.innerHTML=Object.entries(cat).map(([k,name])=>'<button data-tab="'+k+'" class="'+(tab===k?'picked':'')+'">'+name+'</button>').join('');
 let html='';
 const choices=studioChoices;
 if(tab==='body'){
   if(n.kind==='pole')html+='<h3>Rakenne</h3>'+choices('pole',am?{wood:'Puu',pair:'H-pylväs',concrete:'Betoni'}:poleName,n.pole);
   if(n.kind==='tx')html+='<h3>Muuntamo</h3>'+choices('tx',txName,n.tx);
   if(wood&&!tower)html+='<h3>Puun pinta</h3>'+choices('wood',{stock:'Alkuperäinen',kelo:'Kelo',pine:'Kyllästetty',cu:'Tuore kupari'},m.wood||'stock')+choices('cap',{on:'Hattu',off:'Paljas pää'},m.cap===false?'off':'on');
   if(!tower)html+=studioSlider('rise','Korkeuden muutos',Math.round((m.rise||0)*100),0,300,5,' cm');
   html+=studioSlider('angle','Kierto',Math.round(((n.yaw*180/PI)%360+360)%360),0,360,1,'°');
 }else if(tab==='arm'){
   const opts={steel:'Teräs',wood:'Puu',delta:'Leveä kolmio',double:'Kaksois',side:'Sivuorsi'};
   if(single){if(n.pole==='wood')opts.kit='Kolmio-orsi 1 200';opts.strain='Kiristysorsi';if(n.v===20)Object.assign(opts,{vertical:'Pystyorsi',branch:'Haara',pas:'PAS'})}
   if(n.kind==='pole'&&n.v===20&&['wood','a'].includes(n.pole))opts.hook='Koukut';
   if(n.kind==='pole'&&n.v===45&&n.pole==='pair')opts.suspension='Riippueristimet';
   html+='<h3>Orsityyppi</h3>'+choices('arm',opts,n.arm)+'<h3>Teräspinta</h3>'+choices('dark',{no:'Sinkitty',yes:'Tumma'},m.dark?'yes':'no');
   if(['kit','delta','wood','steel','side','double'].includes(n.arm))html+=studioSlider('spacing','Vaihevälin muutos',Math.round((m.spacing||0)*100),-10,40,1,' cm');
 }else if(tab==='pins'){
   html+='<h3>Tarkennus ja valinta</h3>'+choices('phase',{'-1':'Kaikki',0:'Vasen',1:'Keski',2:'Oikea'},st.phase);
   if(chain){
     const isGlass=m.strings?.[st.phase]??m.chain;
     const mixed=st.phase<0&&m.strings?.some(v=>v!==m.strings[0]);
     html+='<h3>Ketju</h3>'+choices('chain',{old:'Vakio',glass:'Lasi Ø175'},mixed?'mixed':isGlass?'glass':'old')+(isGlass&&!mixed?studioSlider('discs','Lautasia',m.counts?.[st.phase]||m.discs||(n.v===45?3:2),2,5,1,' kpl'):'');
   }
   if(!['strain','suspension'].includes(n.arm)){
    html+='<p class="guide">Napsauta L1, L2 tai L3 kuvassa nähdäksesi osan läheltä. Vedä merkkiä pystysuunnassa säätääksesi korkeutta.</p><h3>Tappieristin</h3>'+choices('ins',{tp:'Turun Posliini',white:'Valkoinen',glass:'Vihreä lasi',brown:'Ruskea'},st.phase<0&&m.pins?.some(x=>x!==n.ins)?'mixed':m.pins?.[st.phase]||n.ins);
    html+=studioSlider('offset','Tapin korotus',Math.round((m.offsets?.[Math.max(0,st.phase)]||0)*1000),0,200,5,' mm');
    if(single&&st.phase<0)html+='<button class="plain full" id="toChain">Valitse kiristysorsi ja lasiketjut</button>';
   }else html+='<p>Valitse vaihe säätääksesi ketjua erikseen. Valitse taso-orsi tai kolmio-orsi käyttääksesi tappieristimiä.</p>';
 }else{
   const items=supportList(n);
   html+='<h3>Harukset ja tukipylväät</h3>'+choices('guy',{none:'Ei tukia',single:'Yksi suunta',double:'Molemmat'},n.stays?'custom':n.guy);
   if(items.some(a=>a.type==='wire')){
     html+='<h3>Haruseristin</h3>'+choices('egg',{cross:'Ristieristin',brown:'Ruskea risti',old:'Soikea'},m.egg||'cross');
     html+=studioSlider('eggPos','Kohta alhaalta',Math.round((m.eggPos??.5)*100),35,80,1,' %');
   }
   html+='<p>'+items.length+' tukea · Voit siirtää ankkureita vapaasti maastossa tuentatyökalulla.</p><button class="plain full" id="toStays">'+(st.dirty?'Asenna ja avaa tuenta':'Avaa tuentatyökalu')+'</button>';
 }
 if(n.real)html+='<p>Osan vaihtaminen korvaa kiinteän mallin muokattavalla rakenteella.</p>';
 box.innerHTML=html+'<details id="studioData"><summary>Tekniset tiedot</summary><div id="studioSpecs"></div></details>';
 $('studioData').ontoggle=()=>{if($('studioData')?.open&&studio)$('studioSpecs').innerHTML=describeModel(st.draft,st.visual.root).table};
 foot.innerHTML='<div class="row"><button id="resetTune" class="plain grow">Palauta</button><button id="compareTune" class="plain grow">Pidä · vertaa</button><button class="plain" id="photoTune" title="Kuvaustila (O)">'+icon('camera')+'</button></div><button class="full primary" id="acceptTune"></button>';
 for(const b of $$('[data-tab]'))b.onclick=()=>{st.tab=b.dataset.tab;renderStudio();focusStudio(st.tab)};
 for(const b of $$('[data-part]'))b.onclick=()=>changePart(b.dataset.part,b.dataset.value);
 if($('toChain'))$('toChain').onclick=()=>changePart('arm','strain');
 if($('toStays'))$('toStays').onclick=()=>{closeStudio(st.dirty);if(!studio)openBracing(st.n)};
 $('resetTune').onclick=()=>{st.draft=copyDraft(st.n);st.tab='body';st.phase=-1;rebuildStudio();renderStudio();focusStudio('whole')};
 const c=$('compareTune');c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);compareStudio(true)};c.onlostpointercapture=()=>compareStudio(false);
 $('photoTune').onclick=()=>{st.photo=true;renderStudio()};
 $('acceptTune').onclick=()=>closeStudio(true);
 for(const [id,k,unit] of [['rise',100,' cm'],['angle',1,'°'],['spacing',100,' cm'],['offset',1000,' mm'],['discs',1,' kpl'],['eggPos',100,' %']]){
   dial(id,v=>{
     if(id==='angle'){n.yaw=v*PI/180;n.locked=true}
     else{
       modular(n);
       if(id==='offset')n.mods.offsets=[0,1,2].map(i=>st.phase===-1||i===st.phase?v/k:n.mods.offsets?.[i]||0);
       else if(id==='discs'){
         if(st.phase<0){n.mods.discs=v;n.mods.counts=undefined}
         else n.mods.counts=[0,1,2].map(i=>st.phase===i?v:n.mods.counts?.[i]||n.mods.discs||(n.v===45?3:2));
       }else n.mods[id]=v/k;
     }
     st.pending=true;
   },unit);
   if($(id))$(id).onchange=()=>{flushStudio();if(id!=='angle')focusStudio(tab)};
 }
 updateQuote();
}
function flushStudio(){if(studio?.pending){studio.pending=false;rebuildStudio()}}
function modular(n){
 n.mods??={};
 if(n.real){
   if(n.guy!=='none'||n.stays)n.stays=supportList(n).map(({ref,...a})=>a);
   if(n.stays)n.guy='none';
   n.real=undefined;n.variant=undefined;
 }
}
function changePart(k,value){
 const st=studio,n=st.draft;
 if(k==='phase'){st.phase=+value;renderStudio();focusStudio('pins');return}
 modular(n);const m=n.mods;
 if(k==='wood'){m.wood=value==='stock'?undefined:value;m.cap=value!=='kelo'}
 if(k==='cap')m.cap=value==='on';
 if(k==='pole'||k==='tx'){
   n[k]=value;
   if(value==='tower'){n.stays=undefined;n.guy='none'}
   if(!['wood','concrete'].includes(n.pole)&&['kit','strain','vertical','pas','branch'].includes(n.arm)||n.pole!=='wood'&&n.arm==='kit'||n.pole!=='pair'&&n.arm==='suspension'||!['a','wood'].includes(n.pole)&&n.arm==='hook')n.arm='steel';
   if(n.stays)n.stays=n.stays.map(a=>({...a,leg:paired(n)?a.leg||1:0}));
 }
 if(k==='arm'){n.arm=value;m.spacing=0;if(['strain','suspension'].includes(value))m.chain=true}
 if(k==='ins'){
   if(st.phase<0){n.ins=value;m.pins=undefined}
   else m.pins=[0,1,2].map(i=>i===st.phase?value:m.pins?.[i]||n.ins);
 }
 if(k==='dark')m.dark=value==='yes';
 if(k==='chain'){
   if(st.phase<0){m.chain=value==='glass';m.strings=undefined}
   else m.strings=[0,1,2].map(i=>i===st.phase?value==='glass':m.strings?.[i]??!!m.chain);
 }
 if(k==='egg')m.egg=value;
 if(k==='guy'){n.guy=value;n.stays=undefined}
 rebuildStudio();renderStudio();
 if(!['ins','dark','chain','cap','egg'].includes(k)||st.n.real&&st.tab==='pins')focusStudio(st.tab);
 sound('toggle');
}
