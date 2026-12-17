// In-world workbench. Keep the saved network intact until the quote is accepted.
let studio=null;
const copyDraft=n=>JSON.parse(JSON.stringify(n));
// The labels follow the actual, projected wire seats on the current draft.
function phaseHandles(){
 const st=studio;
 $('handles').hidden=!st||st.tab!=='pins'||st.photo||['strain','cornerArm','suspension'].includes(st.draft.arm);
 if($('handles').hidden)return;
 for(let i=0;i<3;i++){
   const a=to2(st.visual.hv[i].clone().add(V(0,.071,0))),button=$('grip'+i);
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
const studioTabs={body:'Runko',arm:'Orsi',pins:'Eristimet',stay:'Tuenta',light:'Katuvalo',lv:'AMKA'};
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
function parallelRuns(e,st=studio){
 return e.v===.23&&e.a>0&&e.b>0&&st.newRuns?st.newRuns:e.runs||1;
}
function proposedPas(e,st=studio){
 if(e.v!==20)return false;
 return st.coatingChanged||isPas(st.n)!==isPas(st.draft)?isPas(st.draft):!!e.pas;
}
function cableUpgrade(e){
 if(e.v===20)return proposedPas(e)&&!e.pas?Math.round(e.length*4):0;
 return Math.max(0,parallelRuns(e)-(e.runs||1))*Math.round(e.length*7);
}
function quote(){
 const {draft,n}=studio;
 return s.sandbox?0:Math.max(150,costOf(draft)-costOf(n)+150)+adj(n.id).reduce((sum,e)=>sum+cableUpgrade(e),0);
}
function rebuildStudio(){
 const st=studio,n=st.draft;clearStudioPreview();
 const links=adj(n.id);
 st.dirty=JSON.stringify(n)!==JSON.stringify(st.n)||links.some(e=>parallelRuns(e)!==(e.runs||1)||proposedPas(e)!==!!e.pas);
 if(st.dirty){
   const count=Math.max(0,...links.filter(e=>e.v===.23).map(e=>parallelRuns(e)));
   const obj=makeVisual(n,count);st.visual=obj;scene.add(obj.root);st.modified=true;
   for(const e of adj(n.id)){
     const a=e.a===n.id?obj:visualOf(lookup.get(e.a)),b=e.b===n.id?obj:visualOf(lookup.get(e.b));
     st.wires.push(wireMesh(a,b,e.v,proposedPas(e),parallelRuns(e)));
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
 if($('startAmka'))$('startAmka').textContent=studio.dirty?'Asenna ja vedä AMKA':'Vedä AMKA tästä';
 if($('relocate'))$('relocate').textContent=studio.dirty?'Asenna ja siirrä kartalla':'Siirrä kartalla';
 $('compareTune').disabled=!studio.dirty;
}
function closeStudio(commit=false){
 flushStudio();
 const st=studio;
 if(st.photo&&!st.direct){st.photo=false;st.spin=0;renderStudio();return}
 if(commit){
   if(!st.dirty)return;
   if(st.n.tx!==st.draft.tx||st.n.kind!==st.draft.kind){
     const reason=legalPoint(st.draft);if(reason)return toast(reason,true);
   }
   if(!affordable(quote()))return toast('Kassa ei riitä muutokseen.',true);
   clearStudioPreview();memo();pay(quote());
   for(const e of adj(st.n.id)){
     if(e.v===.23){e.cost+=cableUpgrade(e);e.runs=parallelRuns(e)}
     else if(e.v===20){e.cost=(e.cost||0)+cableUpgrade(e);e.pas=proposedPas(e)}
   }
   Object.assign(st.n,st.draft);
 }
 clearStudioPreview();studio=null;braceMoving=-1;braceTarget=null;clearBraceGhost();
 $('hud').classList.remove('supportView');canvas.style.cursor='grab';
 $('handles').hidden=$('studio').hidden=$('reticle').hidden=$('studioRead').hidden=true;$('hud').classList.remove('inStudio');
 camera.clearViewOffset();camera.fov=51;canvas.style.filter='';resize();startView();
 if(commit){rebuild(true);toast('P–'+num(st.n.id)+'  ·  Osat asennettu')}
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
   p.copy(v.hv[st.phase<0?1:st.phase]);p.y-=.06;radius=['strain','cornerArm','suspension'].includes(n.arm)?1.37:.72;pitch=.12;
   yaw=n.yaw+(st.phase===0?-1.07:1.07);
 }else if(tab==='stay'){
   p=origin.clone().add(V(0,3.8,0));radius=Math.max(20,...supportList(n).map(a=>Math.hypot(a.dx,a.dz)*2.65));pitch=.96;yaw=view.yaw;
 }else if(tab==='light'){
   p=v.root.userData.lamp?v.root.localToWorld(v.root.userData.lamp.clone()):origin.clone().add(V(0,6.7,0));
   radius=n.mods?.lamp?4.7:14;pitch=-.25;yaw=n.yaw+(n.mods?.lightAngle??180)*PI/180+.22;
 }else if(tab==='lv'){
   p=v.lv.clone();radius=5;pitch=.06;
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
   if(key==='ins')pic=portrait({...standard,pole:'wood',real:n.real&&n.real!=='transformer'?n.real:null,arm:'steel',ins:v,kind:'pole'},'pin');
   return '<button data-part="'+key+'" data-value="'+v+'" class="'+(String(value)===v?'picked ':'')+(pic?'visualOption':'')+'">'+(pic?'<span class="sample">'+pic+'</span>':'')+name+'</button>';
 }).join('')+'</div>';
}
function chooseStudioTab(tab){
 flushStudio();studio.tab=tab;braceMoving=-1;
 renderStudio();$('studioBody').scrollTop=0;focusStudio(tab);
}
function renderStudio(){
 const st=studio,n=st.draft,m=n.mods||{},tab=st.tab,single=n.kind==='pole'&&['wood','concrete'].includes(n.pole);
 const am=n.v===.23,tower=n.tx==='tower',wood=n.pole!=='concrete'&&n.pole!=='a',chain=['strain','cornerArm','suspension','branch'].includes(n.arm);
 const box=$('studioBody'),tabs=$('studioTabs'),foot=$('studioFoot');
 $('reticle').hidden=!st.photo;canvas.style.filter='';
 $('studioNo').textContent='P–'+num(n.id)+'    /    '+volts(n.v);
 $('keepDesign').hidden=st.photo||n.kind==='source';
 $('studioHeading').textContent=st.photo?'Kuvaustila':'Pylväspaja';
 clearBraceGhost();$('hud').classList.toggle('supportView',inSupports());
 if(!inSupports()){braceTarget=null;braceMoving=-1;canvas.style.cursor='grab'}
 if(st.photo){photoPanel();return}
 const cat={...studioTabs};if(am){delete cat.arm;delete cat.pins}if(tower){delete cat.stay;delete cat.arm}
 tabs.innerHTML=Object.entries(cat).map(([k,name])=>'<button data-tab="'+k+'" class="'+(tab===k?'picked':'')+'">'+name+'</button>').join('');
 let html='';
 const choices=studioChoices;
 if(tab==='body'){
   if(st.n.kind==='pole'&&!am)html+='<h3>Käyttö</h3>'+choices('kind',{pole:'Pylväs',tx:'Muuntamo',switch:'Erotin'},n.kind);
   if(n.kind==='pole')html+='<h3>Rakenne</h3>'+choices('pole',am?{wood:'Puu',pair:'Portaalipylväs',concrete:'Betoni'}:poleName,n.pole);
   if(n.kind==='tx')html+='<h3>Muuntamo</h3>'+choices('tx',txName,n.tx);
   if(wood&&!tower)html+='<h3>Puun pinta</h3>'+choices('wood',{stock:'Alkuperäinen',kelo:'Kelo',pine:'Kyllästetty',cu:'Kuparikyllästetty'},m.wood||'stock')+choices('cap',{on:'Hattu',off:'Paljas pää'},m.cap===false?'off':'on');
   if(!tower)html+=studioSlider('rise','Korkeuden muutos',Math.round((m.rise||0)*100),0,300,5,' cm');
   if(n.real&&n.real!=='transformer')html+='<h3>Versio</h3>'+choices('variant',{A:'A',B:'B',C:'C',D:'D'},n.variant);
   if(wood&&!tower&&!m.wood)html+=choices('finish',{normal:'Luonnollinen',aged:'Harmaa'},n.finish);
   if(n.kind!=='source')html+='<button class="plain full" id="relocate">Siirrä pylvästä kartalla</button>';
   html+=studioSlider('angle','Kierto',Math.round(((n.yaw*180/PI)%360+360)%360),0,360,1,'°');
 }else if(tab==='arm'){
   const opts={steel:'Teräksinen taso-orsi',wood:'Puinen taso-orsi',delta:'Leveä kolmio-orsi',double:'Kaksoisorsi',side:'Sivuorsi'};
   if(single){if(n.pole==='wood')opts.kit='Kolmio-orsi';opts.cornerArm='Kulmaorsi';opts.strain='Kiristysorsi';if(n.v===20)Object.assign(opts,{vertical:'Pystyjärjestys',branch:'Haaroitusorsi',pas:'PAS-kannatusorsi'})}
   if(n.kind==='pole'&&n.v===20&&['wood','a'].includes(n.pole))opts.hook='Koukut ja latvatappi';
   if(n.kind==='pole'&&n.v===45&&n.pole==='pair')opts.suspension='Riippueristinketjut';
   html+='<h3>Orsi tai koukkurakenne</h3>'+choices('arm',opts,n.arm)+'<h3>Teräspinta</h3>'+choices('dark',{no:'Sinkitty',yes:'Tumma'},m.dark?'yes':'no');
   if(n.arm==='cornerArm')html+='<h3>Vetosuunta</h3>'+choices('pull',{left:'Vasemmalle',right:'Oikealle'},m.pull||'left');
   if(n.v===20){
     const surfaces=new Set(adj(n.id).filter(e=>e.v===20).map(e=>proposedPas(e)?'pas':'bare'));
     html+='<h3>Johdin · liittyvät jänteet</h3>'+choices('coating',{bare:'Paljas Al',pas:'PAS · päällystetty'},surfaces.size>1?'mixed':[...surfaces][0]||(isPas(n)?'pas':'bare'));
   }
   if(['kit','delta','wood','steel','side','double'].includes(n.arm))html+=studioSlider('spacing','Tappijaon muutos',Math.round((m.spacing||0)*100),-10,40,1,' cm');
 }else if(tab==='pins'){
   html+='<h3>Tarkennus ja valinta</h3>'+choices('phase',{'-1':'Kaikki',0:'L1',1:'L2',2:'L3'},st.phase);
   if(chain){
     const values=[0,1,2].map(i=>m.sdiChains?.[i]?'sdi':(m.strings?.[i]??m.chain)?'glass':'old');
     const pick=st.phase>=0?values[st.phase]:new Set(values).size>1?'mixed':values[0];
     html+='<h3>'+(n.arm==='branch'?'Haaran vetoeristimet':n.arm==='suspension'?'Riippueristimet':'Vetoeristimet')+'</h3>'+choices('chain',{old:'Vakio',glass:'Lasi Ø175',sdi:'SDI38'},pick)+(pick==='glass'?studioSlider('discs','Lautasia',m.counts?.[st.phase]||m.discs||(n.v===45?3:2),2,5,1,' kpl'):'');
   }
   if(!['strain','cornerArm','suspension'].includes(n.arm)){
    const stock=n.real&&n.real!=='transformer';
    const kinds={sdi:'SDI38',tp:'Turun Posliini',white:'Valkoinen posliini',glass:'Vihreä lasi',brown:'Ruskea posliini'};
    if(stock)delete kinds.white;
    const pins=[0,1,2].map(i=>{const key=m.pins?.[i]||n.ins;return stock&&key==='white'?'sdi':key});
    html+='<h3>'+(n.arm==='branch'?'Runkolinjan tappieristimet':'Tappieristin')+'</h3>'+choices('ins',kinds,st.phase<0?(new Set(pins).size>1?'mixed':pins[0]):pins[st.phase]);
    html+='<p class="guide">Valitse vaihe kuvasta. Vedä merkkiä säätääksesi tapin korkeutta.</p>';
    html+=studioSlider('offset','Tapin korotus',Math.round((m.offsets?.[Math.max(0,st.phase)]||0)*1000),0,200,5,' mm');
    if(single&&st.phase<0)html+='<button class="plain full" id="toChain">Valitse kiristysorsi ja lasiketjut</button>';
   }else html+='<p>Vaihda yksittäistä eristintä valitsemalla vaihe. SDI38 on tappieristin. Ketjun paikalla se on pelin vapaa sovitus.</p>';
 }else if(tab==='light'){
   html+='<h3>Suurpainenatrium · SON-T 100 W</h3>'+choices('lamp',{off:'Ei valoa',on:'Katuvalo'},m.lamp?'on':'off');
   if(m.lamp){
     const top=tower?6.8:st.visual.root.userData.footToTop-.25;
     html+=studioSlider('lightAngle','Varren suunta',m.lightAngle??180,0,360,1,'°')+
       studioSlider('lightArm','Varren ulottuma',m.lightArm??2.3,.8,4,.1,' m')+
       studioSlider('lightHeight','Kiinnityskorkeus',Math.min(top,m.lightHeight??(am?6.6:7.9)),3.5,top,.05,' m')+
       '<p>Valaisin syttyy yöllä. K vaihtaa valaistusta koko maailmassa.</p>';
   }
   html+='<button class="plain full" id="nightView">'+(lightKey==='night'?'Näytä päivällä':'Katso yöllä')+'</button>';
 }else if(tab==='lv'){
   const active=rackSize(n);
   html+='<h3>Rinnakkaiset AMKA-johdot</h3>'+choices('amka',{1:'Yksi',2:'Kaksi',3:'Kolme'},st.newRuns||active||m.amka||1)+
    '<p>'+(active?'Määrä koskee pylvääseen liittyviä AMKA-jänteitä. Pihaliittymät pysyvät yksittäisinä.':'Valinta otetaan käyttöön seuraavassa vedossa. Kannattimet ilmestyvät vasta johdon mukana.')+'</p>'+
    '<button class="plain full" id="startAmka">'+(st.dirty?'Asenna ja vedä AMKA':'Vedä AMKA tästä')+'</button>';
 }else{
   const items=supportList(n);
   html+='<div id="studioSupports"></div><h3>Valmiit tuennat</h3>'+choices('guy',{none:'Ei tukia',single:'Yksi suunta',double:'Molemmat'},n.stays?'custom':n.guy);
   if(items.some(a=>a.type==='wire')){
     html+='<h3>Haruseristin</h3>'+choices('egg',{cross:'Ristieristin',brown:'Ruskea risti',old:'Soikea'},m.egg||'cross');
     html+=studioSlider('eggPos','Kohta alhaalta',Math.round((m.eggPos??.5)*100),35,80,1,' %');
   }
 }
 if(n.real&&['arm','body'].includes(tab))html+='<p>Rungon tai orren vaihtaminen muuttaa tämän mallin osista kootuksi pylvääksi.</p>';
 const browse=['arm','pins','stay','light'].includes(tab);
 const closePart=selectedPart(n,tab,st.phase),partTitle=partCatalog.find(row=>row[0]===closePart)?.[1];
 if(browse)html='<button id="inspectPart" class="plain full">'+icon('catalog')+(partTitle?'Tutki · '+partTitle:'Avaa osanäyttely')+'</button>'+html;
 box.innerHTML=html+'<details id="studioData"><summary>Tekniset tiedot</summary><div id="studioSpecs"></div></details>';
 if(browse)$('inspectPart').onclick=()=>{flushStudio();openParts(closePart||'sdi')};
 $('studioData').ontoggle=()=>{if($('studioData')?.open&&studio)$('studioSpecs').innerHTML=describeModel(st.draft,st.visual.root).table};
 foot.innerHTML='<div class="row"><button id="resetTune" class="plain grow">Palauta</button><button id="compareTune" class="plain grow">Pidä · vertaa</button><button class="plain" id="photoTune" title="Kuvaustila (O)">'+icon('camera')+'</button></div><button class="full primary" id="acceptTune"></button>';
 for(const b of $$('[data-tab]'))b.onclick=()=>chooseStudioTab(b.dataset.tab);
 for(const b of $$('[data-part]'))b.onclick=()=>changePart(b.dataset.part,b.dataset.value);
 if($('toChain'))$('toChain').onclick=()=>changePart('arm','strain');
 if(inSupports()){
   if(braceTarget!==n){braceTarget=n;braceMoving=-1;braceLift=mountLimit(n)-.7;braceLeg=paired(n)?-1:0}
   bracePanel();
 }
 if(tab==='light')$('nightView').onclick=()=>{lighting(lightKey==='night'?'day':'night');renderStudio()};
 if(tab==='lv')$('startAmka').onclick=()=>{
   flushStudio();const runs=st.newRuns||rackSize(n)||m.amka||1;
   closeStudio(st.dirty);
   if(!studio)changeMode('line',null,{from:st.n,style:{...standard,v:.23,mods:{amka:runs}}});
 };
 if(tab==='body'&&$('relocate'))$('relocate').onclick=()=>{
   flushStudio();closeStudio(st.dirty);if(!studio)changeMode('move',null,{node:st.n});
 };
 $('resetTune').onclick=()=>{st.newRuns=null;st.coatingChanged=false;st.draft=copyDraft(st.n);st.tab='body';st.phase=-1;rebuildStudio();renderStudio();focusStudio('whole')};
 const c=$('compareTune');c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);compareStudio(true)};c.onlostpointercapture=()=>compareStudio(false);
 $('photoTune').onclick=()=>{st.photo=true;renderStudio()};
 $('acceptTune').onclick=()=>closeStudio(true);
 for(const [id,k,unit] of [['lightHeight',1,' m'],['lightArm',1,' m'],['lightAngle',1,'°'],['rise',100,' cm'],['angle',1,'°'],['spacing',100,' cm'],['offset',1000,' mm'],['discs',1,' kpl'],['eggPos',100,' %']]){
   dial(id,v=>{
     if(id.startsWith('light')){n.mods??={};n.mods[id]=v}
     else if(id==='angle'){n.yaw=v*PI/180;n.locked=true}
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
   if(n.real!=='transformer'){
     if(n.ins==='white')n.ins='sdi';
     if(n.mods.pins)n.mods.pins=n.mods.pins.map(k=>k==='white'?'sdi':k);
   }
   n.real=undefined;n.variant=undefined;
 }
}
function changePart(k,value){
 const st=studio,n=st.draft;
 if(k==='phase'){flushStudio();st.phase=+value;renderStudio();focusStudio('pins');return}
 // Selecting the active part must not replace an imported pole or clear
 // custom supports, the pin spacing, or separately selected chain types.
 if(['arm','pole','tx','kind','variant'].includes(k)&&n[k]===value)return;
 if(k==='dark'&&!!n.mods?.dark===(value==='yes'))return;
 if(k==='wood'&&(n.mods?.wood||'stock')===value)return;
 if(k==='cap'&&(n.mods?.cap!==false)===(value==='on'))return;
 const originalPins=k==='ins'&&n.real&&n.real!=='transformer';
 if(originalPins){
   const same=i=>phaseName(n,i)===insNames[value];
   if(st.phase<0?[0,1,2].every(same):same(st.phase))return;
 }
 if(k==='variant'){
   n.variant=value;
   if(!n.stays)n.guy=variantGuy(n.real,value);
 }
 if(!originalPins&&!['variant','lamp','amka','finish','coating'].includes(k))modular(n);
 const m=n.mods??={};
 if(k==='lamp'){m.lamp=value==='on';if(!m.lamp)m.lampOnly=false}
 if(k==='amka'){st.newRuns=+value;m.amka=+value}
 if(k==='finish'){n.finish=value;m.wood=undefined}
 if(k==='kind'){
   n.kind=value;n.pole='wood';n.tx=value==='tx'?'single':undefined;n.arm='steel';
   if(n.stays)n.stays=n.stays.map(a=>({...a,leg:0}));
 }
 if(k==='wood'){m.wood=value==='stock'?undefined:value;m.cap=value!=='kelo'}
 if(k==='cap')m.cap=value==='on';
 if(k==='pole'||k==='tx'){
   n[k]=value;
   if(value==='tower'){n.stays=undefined;n.guy='none';n.arm='steel'}
   if(!['wood','concrete'].includes(n.pole)&&['kit','cornerArm','strain','vertical','pas','branch'].includes(n.arm)||n.pole!=='wood'&&n.arm==='kit'||n.pole!=='pair'&&n.arm==='suspension'||!['a','wood'].includes(n.pole)&&n.arm==='hook')n.arm='steel';
   if(n.stays)n.stays=n.stays.map(a=>({...a,leg:paired(n)?a.leg||1:0}));
 }
 if(k==='pull')m.pull=value;
 if(k==='coating'){m.coating=value;st.coatingChanged=true}
 if(k==='arm'){
   n.arm=value;m.spacing=0;
   if(['strain','cornerArm','suspension'].includes(value)&&m.chain===undefined&&!m.strings)m.chain=true;
 }
 if(k==='ins'){
   if(st.phase<0){n.ins=value;m.pins=undefined}
   else m.pins=[0,1,2].map(i=>i===st.phase?value:m.pins?.[i]||n.ins);
 }
 if(k==='dark')m.dark=value==='yes';
 if(k==='chain'){
   m.sdiChains=[0,1,2].map(i=>st.phase<0||i===st.phase?value==='sdi':!!m.sdiChains?.[i]);
   if(st.phase<0){m.chain=value==='glass';m.strings=undefined}
   else m.strings=[0,1,2].map(i=>i===st.phase?value==='glass':m.strings?.[i]??!!m.chain);
 }
 if(k==='egg')m.egg=value;
 if(k==='guy'){braceMoving=-1;n.guy=value;n.stays=undefined}
 rebuildStudio();renderStudio();
 if(!['ins','dark','chain','cap','egg'].includes(k)||st.n.real&&st.tab==='pins')focusStudio(st.tab);
 
}
