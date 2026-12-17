// The catalogue renders the actual construction meshes, including the uploaded FBX set.
const variantGuy=(real,v)=>real!=='corner'?'none':v==='B'||v==='C'?'single':'double';
let depot=null,lastModel=0;
// Frame the visible assembly, including offset arms and luminaire brackets.
// Use the actual model vertices once per selection. Keep the 8 corners for
// projection when the layout, viewing angle or viewport aspect changes.
function modelFrame(root,n,detail){
 const {hv,lv,lamp,footToTop}=root.userData,am=n.v===.23;
 const top=am?lv:hv[1],box=new T.Box3(),point=V();
 let cut=0;
 if(detail==='pin'){
   const mid=top.clone();mid.y-=.088;
   box.setFromCenterAndSize(mid,V(.29,.39,.29));
 }else{
   if(detail==='head'&&n.tx!=='tower'){
     const low=am?lv.y:Math.min(...hv.map(p=>p.y));
     const drop=n.kind==='tx'?6.9:n.kind==='switch'||n.kind==='source'?3.74:n.arm==='branch'?2.9:am?1.86:1.55;
     cut=Math.max(0,Math.min(low-drop,lamp?lamp.y-1:Infinity));
   }
   for(const part of root.children){
     if(!part.isMesh||part.userData.level===-1)continue;
     const a=part.geometry.attributes.position;
     if(part.matrixAutoUpdate)part.updateMatrix();
     for(let i=0;i<a.count;i++){
       point.fromBufferAttribute(a,i).applyMatrix4(part.matrix);
       if(point.y>=cut)box.expandByPoint(point);
     }
   }
   if(box.isEmpty())box.expandByPoint(top);
   box.expandByPoint(V(0,cut,0));
   if(footToTop)box.expandByPoint(V(0,footToTop,0));
 }
 const center=box.getCenter(V()),corners=[];
 for(const a of [box.min,box.max])for(const b of [box.min,box.max])for(const c of [box.min,box.max])
   corners.push(V(a.x,b.y,c.z).sub(center));
 return {center,corners};
}
function fitModel(bounds,axis,aspect,fill=.84){
 const right=V().crossVectors(UP,axis).normalize(),top=V().crossVectors(axis,right);
 const slope=fill*Math.tan(PI/10);
 let r=.35;
 for(const p of bounds.corners)r=Math.max(r,p.dot(axis)+Math.max(Math.abs(p.dot(right))/aspect,Math.abs(p.dot(top)))/slope);
 return r;
}
function makeDepot(){
 const engine=new T.WebGLRenderer({antialias:true,alpha:true});
 engine.setPixelRatio(Math.min(1.7,devicePixelRatio));
 const stage=new T.Scene(),eye=new T.PerspectiveCamera(36,1,.05,110);
 const sun=new T.DirectionalLight(0xfff0d4,2.65),rim=new T.DirectionalLight(0xe4f0ff,1.7);
 sun.position.set(-6,13,9);rim.position.set(6,7,-4);
 stage.add(new T.HemisphereLight(0xfafcff,0xe3d3bd,1.75),sun,rim);
 const floor=new T.GridHelper(28,28,0x939683,0xadada1);
 floor.material.transparent=true;floor.material.opacity=.18;stage.add(floor);
 const base=new T.Mesh(new T.PlaneGeometry(38,38),new T.ShadowMaterial({opacity:.18}));
 base.rotation.x=-PI/2;base.position.y=-.018;base.receiveShadow=true;stage.add(base);
 engine.shadowMap.enabled=true;engine.shadowMap.type=T.PCFSoftShadowMap;
 engine.shadowMap.autoUpdate=false;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-8,top:15,near:.1,far:65});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.014;
 return {engine,stage,eye,root:null};
}
// Designs belong to the browser, independent of world seed or save slot.
// Keep a copy of the draft, never network ids, balances, neighbours or positions.
const libraryKey='linjamaa.designs.1';
const builtins=presets;
function readDesigns(){
 try{
   const data=JSON.parse(localStorage.getItem(libraryKey)||'[]');
   if(!Array.isArray(data))return [];
   return data.filter(d=>d&&typeof d.name==='string'&&d.name.length<=42&&
     ['line','tx','switch','pole'].includes(d.kind)&&[20,45,.23].includes(d.style?.v)&&
     Object.hasOwn(armName,d.style.arm)&&Object.hasOwn(poleName,d.style.pole));
 }catch{return []}
}
function designLabel(row){
 const st=row.style;
 const type=row.kind==='tx'?txName[st.tx]:st.mods?.lampOnly?'Katuvalo':st.v===.23?'AMKA':armName[st.arm];
 return [row.name,volts(st.v)+' · '+type,row.kind,st];
}
const escapeLabel=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function saveAsDesign(){
 if(!studio||studio.photo||studio.draft.kind==='source')return;
 flushStudio();
 const n=studio.draft;
 const style=copyDraft({...copyStyle(n),stays:n.stays});
 const kind=n.kind==='pole'&&!n.mods?.lampOnly?'line':n.kind;
 const count=studio.newRuns||rackSize(n);
 if(count)style.mods={...style.mods,amka:count};
 dialog('Tallenna oma malli',
   '<form id="designForm"><label for="designName">Mallin nimi</label><input id="designName" type="text" placeholder="Esim. Kylätien kulma" maxlength="42" autocomplete="off" required>'+
   '<p>Osat, vaihekohtaiset asetukset ja tuet tallentuvat tähän selaimeen. Löydät mallin näyttelyn Omat-välilehdeltä myös muissa maailmoissa.</p>'+
   '<div id="designIssue" role="status"></div><button class="primary full" type="submit">Tallenna näyttelyyn</button></form>');
 $('designName').focus();
 $('designForm').onsubmit=e=>{
   e.preventDefault();
   const name=$('designName').value.trim(),list=readDesigns();
   if(!name||name.length>42){$('designIssue').textContent='Anna mallille nimi.';return}
   if(list.some(x=>x.name.toLowerCase()===name.toLowerCase())){
     $('designIssue').textContent='Nimi on jo käytössä. Valitse toinen nimi.';return;
   }
   list.push({name,kind,style});
   try{localStorage.setItem(libraryKey,JSON.stringify(list))}
   catch{$('designIssue').textContent='Selain ei voinut tallentaa mallia.';return}
   lastModel=builtins.length+list.length-1;
   modal.close();toast('Malli tallennettu · Näyttely → Omat');
 };
}
$('keepDesign').onclick=saveAsDesign;
// Preserve searches from older versions and common field terminology.
function foldTerm(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
   .replace(/sdi[\s-]*38/g,'sdi38').replace(/(\d)[.,](\d)/g,'$1$2')
   .replace(/[\s\-·/×]+/g,' ').trim();
}
function catalogTerms([label,desc,kind,style]){
 const n={...standard,...style,kind:kind==='line'?'pole':kind},m=n.mods||{};
 const terms=[label,desc,volts(n.v),timberName(n),m.lamp?'valaisin suurpainenatrium SON katuvalo':''];
 if(n.kind==='tx')terms.push(txName[n.tx],'jakelumuuntamo muuntaja',n.tx==='pair'?'kaksipylväsmuuntamo muuntajapylväikkö':n.tx==='single'?'yksipylväsmuuntamo muuntajapylväs':'');
 else terms.push(poleName[n.pole],n.pole==='pair'?'H-pylväs portaali':'');
 if(n.v===.23){
   if(!m.lampOnly)terms.push('AMKA riippukierrejohto 400 230 V');
 }else{
   if(n.tx!=='tower')terms.push(armName[n.arm],{
     hook:'koukkulinja koukkuasennus eristinkoukku latvatappi',
     cornerArm:'kulmapylväs kulmarulla vekapyörä vetopyöräkannatin',
     branch:'haara haarapylväs jomppi',strain:'kiristyspylväs kiristyseristin jomppi',
     vertical:'pystyorsi sivuorsi',kit:'kolmioorsi',suspension:'riippueristin'
   }[n.arm]);
   const strings=['strain','suspension','cornerArm','branch'].includes(n.arm)&&n.tx!=='tower';
   if(!strings||n.arm==='branch')terms.push('tappieristin');
   for(let i=0;i<3;i++){
     terms.push(phaseName(n,i));
     if(strings)terms.push(chainName(n,i));
   }
   if(terms.includes('SDI38'))terms.push('posliini vetoholkki tappieristin');
   if(strings&&[0,1,2].some(i=>usesGlass(n,i)))terms.push('lasiketju lasieristin');
   terms.push(isPas(n)?'PAS päällystetty avojohto':'paljas avojohto alumiini');
 }
 if(n.stays?.some(a=>a.type==='wire')||!n.stays&&n.guy!=='none')terms.push('harus harukset');
 if(n.stays?.some(a=>a.type==='prop'))terms.push('tukipylväs tukipuu');
 return foldTerm(terms.join(' '));
}
function catalog(){
 const mine=readDesigns(),presets=[...builtins,...mine.map(designLabel)],own=i=>i>=builtins.length;
 if(!presets[lastModel])lastModel=0;
 dialog('Pylväsnäyttely','<div id="bench"><div id="rack"><input id="catalogSearch" type="search" aria-label="Hae rakenteita" placeholder="Hae mallia tai osaa…"><div id="rackFilters"></div><div id="rackList"></div></div>'+
 '<div id="technical"><div id="rotor"><div id="viewport"></div><div class="drawingNo" id="drawingNo"></div><div id="zoomSet"><button id="whole">Koko malli</button><button id="detail">Orsi</button><button id="lampZoom">Valaisin</button></div><div id="showAngles"><button id="face">Edestä</button><button id="sideCam">Sivulta</button><button id="overCam">Ylhäältä</button><button id="spinCam">Kierto</button></div><div class="rotateNote">Vedä ja zoomaa rullalla</div></div>'+
 '<div id="order"><div class="row spread"><button id="fav" title="Lisää suosikkeihin" aria-label="Suosikki"></button><strong class="grow" id="modelName"></strong><strong id="modelPrice"></strong><button id="forgetModel" class="ic" title="Poista oma malli" aria-label="Poista oma malli" hidden>'+icon('trash')+'</button></div><div id="forgetCheck" hidden><span>Poistetaanko malli näyttelystä?</span><button id="forgetCancel">Peru</button><button id="forgetYes">Poista</button></div><div id="modelInfo"></div><details id="modelSpecs"><summary>Tekniset tiedot</summary><div id="modelData"></div></details>'+
 '<div class="row" id="varRow"><span>Versio</span><div class="switch" id="variants"></div></div>'+
 '<div class="row"><button id="unitPick" class="plain grow">Sijoita pylväs</button><button class="primary grow" id="choose"></button></div></div></div></div>');
 modal.classList.add('workshop');
 $('dismiss').insertAdjacentHTML('beforebegin','<button id="partAccess" class="plain">'+icon('catalog')+' Tutki osia</button>');
 if($('partAccess'))$('partAccess').onclick=()=>{setSpin(false);openParts(selectedPart(spec))};
 if(!depot)depot=makeDepot();
 depot.release?.();
 const {engine,stage,eye}=depot,canvas=engine.domElement;
 $('viewport').appendChild(canvas);
 let chosenIndex=lastModel,variant=cfg.variant||'A',zoomed=true,yaw=.44,pitch=.12,distance=1,drag=null,filter=0,spec,center=V();
 if(own(chosenIndex)){filter=6;variant=presets[chosenIndex][3].variant||'A'}
 let spin=false,alive=true,bounds=null;
 const savedKey='linjamaa.favourites';
 let favorites=new Set();
 try{favorites=new Set(JSON.parse(localStorage.getItem(savedKey)||'[]'))}catch{}
 const groups=['Kaikki','20 kV','45 kV','Muuntamot','0,4 kV','★','Omat'];
 // Preserve saved stars when the product description changes.
 const mark=i=>own(i)?'mine/'+presets[i][0]:'preset/'+i;
 const legacy=["Kulmaorsi Kulmarullat · lasiketjut","Valaisinpylväs 100 W · suurpainenatrium","Tievarsi 20 kV · katuvalo","Kaksi AMKA-johtoa 0,4 kV · katuvalo","Kolmio-orsi 1 200 Kelo · Turun Posliini","Kuparikyllästetty Kolmio · uusi mänty","Kyllästetty mänty Kolmio · lasi","Lasiketju 20 2 × Ø175 · kiristys","Lasiketju 45 3 × Ø175 · kiristys","Kannatuspylväs 20 kV · SDI-38","Kulmapylväs 20 kV · harukset","Jakelumuuntamo 20 kV · yksi pylväs","Haaroitusorsi Poikittainen haara","Kiristysorsi Kiristyseristimet","Pystyorsi Vaiheet allekkain","Riippueristimet 45 kV · H-pylväs","Puuorsi Puinen taso-orsi","Koukkuasennus Lasi · harmaa puu","A-pylväs Koukut · posliini","Taso-orsi Teräs · SDI-38","PAS-johto Päällystetty avojohto","Kaksoisorsi Kaksi ortta","Erotinpylväs Linjaerotin","Pylväsmuuntamo Kaksi pylvästä","Pylväsmuuntamo Paisuntasäiliö","Tornimuuntamo Tiili · peltikatto","AMKA Riippukierrejohto · 0,4 kV","Portaali 45 kV · runko"];
 legacy.forEach((key,i)=>{if(favorites.delete(key))favorites.add(mark(i))});
 for(const [old,name] of [['Kannatuspylväs 20 kV · teräsorsi','Kannatuspylväs'],['Taso-orsi Teräs · 1 100 mm','Taso-orsi']]){
   const i=presets.findIndex(p=>p[0]===name);
   if(i>=0&&favorites.delete(old))favorites.add(mark(i));
 }
 function favIcon(){
   const on=favorites.has(mark(chosenIndex));
   $('fav').textContent=on?'★':'☆';$('fav').title=on?'Poista suosikeista':'Lisää suosikkeihin';
   $('fav').setAttribute('aria-pressed',String(on));
 }
 $('fav').onclick=()=>{
   const key=mark(chosenIndex);if(favorites.has(key))favorites.delete(key);else favorites.add(key);
   try{localStorage.setItem(savedKey,JSON.stringify([...favorites]))}catch{}
   favIcon();if(filter===5)list();
 };
 const matches=i=>filter===0||filter===1&&presets[i][2]!=='tx'&&[undefined,20].includes(presets[i][3].v)||filter===2&&presets[i][3].v===45||filter===3&&presets[i][2]==='tx'||filter===4&&presets[i][3].v===.23||filter===5&&favorites.has(mark(i))||filter===6&&own(i);
 const indexTerms=presets.map(catalogTerms);
 let query=[];
 const visible=i=>matches(i)&&query.every(word=>indexTerms[i].includes(word));
 $('catalogSearch').oninput=()=>{query=foldTerm($('catalogSearch').value).split(/\s+/).filter(Boolean);list()};
 const pivot=V();
 let previous=0,run=false,range=0,lastWidth=0,lastHeight=0;
 function render(){if(!run){run=true;requestAnimationFrame(paint)}}
 function paint(now){
   run=false;
   const port=$('viewport');if(!alive||!port||!modal.open||!depot.root)return;
   const w=port.clientWidth,h=port.clientHeight;if(!w||!h)return;
   if(lastWidth!==w||lastHeight!==h){
     engine.setSize(w,h,false);eye.aspect=w/h;eye.updateProjectionMatrix();lastWidth=w;lastHeight=h;
   }
   if(spin&&!drag)yaw+=Math.min(.04,(now-previous)/1000)*.32;
   const dir=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
   const inset=h>360?48:h>228?38:29;
   const content=Math.max(.46,1-inset*2/h);
   const r=bounds?distance*fitModel(bounds,dir,eye.aspect/content,.88*content):distance;
   const t=!range||reducedMotion()?1:1-Math.exp(-clamp((now-previous)/1000,0,.045)*12);
   range=mix(range,r,t);pivot.lerp(center,t);previous=now;
   eye.position.copy(pivot).addScaledVector(dir,range);eye.lookAt(pivot);engine.render(stage,eye);
   if(spin||Math.abs(r-range)+pivot.distanceTo(center)>.001)render();
 }
 function resetCamera(detail){
   zoomed=detail;
   bounds=modelFrame(depot.root,spec,detail?'head':'full');
   center.copy(bounds.center);distance=1;
   yaw=spec.real==='corner'?.50:.59;pitch=detail?-.12:.12;
   $('whole').classList.toggle('sel',!detail);$('detail').classList.toggle('sel',detail);render();
 }
 function display(index,resetVariant=true){
   chosenIndex=lastModel=index;$('technical').hidden=false;
   const [label,desc,kind,style]=presets[index];
   if(resetVariant||own(index))variant=style.variant||'A';
   $('forgetModel').hidden=!own(index);
   $('forgetCheck').hidden=true;
   const adjustable=!own(index)&&['corner','straight'].includes(style.real);
   spec={...standard,...style,kind:kind==='line'?'pole':kind,id:3,x:0,z:0,variant,yaw:0};
   if(style.stays&&style.yaw){
     spec.stays=turnedStays(style.stays,-style.yaw);
   }
   if(adjustable)spec.guy=variantGuy(spec.real,variant);
   if(depot.root)freeGroup(depot.root);
   favIcon();$('lampZoom').hidden=!spec.mods?.lamp;
   $('detail').textContent=spec.v===.23||spec.arm==='hook'?'Lähikuva':'Orsi';
   $('detail').hidden=spec.tx==='tower';
   engine.shadowMap.needsUpdate=true;
   depot.root=makeVisual(spec,spec.v===.23&&!spec.mods?.lampOnly?spec.mods?.amka||1:0).root;depot.root.position.set(0,0,0);stage.add(depot.root);
   $('modelName').textContent=label;
   $('modelPrice').textContent=s.sandbox?'':euros(costOf(spec));
   const info=describeModel(spec,depot.root);
   $('modelInfo').innerHTML=info.brief;
   $('modelData').innerHTML=info.table;
   $('modelData').scrollTop=0;
   $('drawingNo').textContent=volts(spec.v)+'   /   '+String(index+1).padStart(2,'0')+(adjustable?'–'+variant:'');
   $('varRow').hidden=!adjustable;
   $('choose').textContent=kind==='pole'?'Sijoita valaisinpylväs':kind==='line'?'Vedä linjaa':kind==='tx'?'Sijoita muuntamo':'Sijoita erotin';
   $('unitPick').hidden=kind!=='line';
   for(const b of $$('[data-model]'))b.classList.toggle('active',+b.dataset.model===index);
   for(const b of $$('[data-variant]'))b.classList.toggle('sel',b.dataset.variant===variant);
   range=0;resetCamera(zoomed);
   // Present a real frame before thumbnail jobs can occupy the first RAF.
   if(!lastWidth)paint(performance.now());
 }
 function list(){
   $('rackFilters').innerHTML=groups.map((label,i)=>'<button data-group="'+i+'" class="'+(i===filter?'active':'')+'">'+label+'</button>').join('');
   for(const b of $$('[data-group]'))b.onclick=()=>{filter=+b.dataset.group;list()};
   $('rackList').innerHTML=presets.map(([a,b,kind,st],i)=>visible(i)?'<button data-model="'+i+'"><span class="code">'+String(i+1).padStart(2,'0')+'</span><span class="silhouette">'+portrait({...standard,...st,kind:kind==='line'?'pole':kind})+'</span><span><b>'+escapeLabel(a)+'</b><small>'+escapeLabel(b)+'</small></span><i>›</i></button>':'').join('');
   for(const b of $$('[data-model]')){b.onclick=()=>display(+b.dataset.model);b.ondblclick=()=>apply(presets[+b.dataset.model][2])}
   $('rackList').scrollTop=0;
   const first=presets.findIndex((v,i)=>visible(i));
   if(first<0){$('rackList').innerHTML='<p class="noResults">'+(filter===6&&!mine.length?'Tallenna oma rakenne pylväspajan painikkeella Tallenna malli.':'Ei osumia. Kokeile toista hakusanaa tai valitse Kaikki.')+'</p>';$('technical').hidden=true;return}
   if(!visible(chosenIndex)){chosenIndex=first;variant='A'}
   display(chosenIndex,false);
 }
 $('forgetModel').onclick=()=>{$('forgetCheck').hidden=false};
 $('forgetCancel').onclick=()=>{$('forgetCheck').hidden=true};
 $('forgetYes').onclick=()=>{
   if(!own(chosenIndex))return;
   const i=chosenIndex-builtins.length;
   const next=readDesigns().filter(d=>d.name!==mine[i].name);
   try{localStorage.setItem(libraryKey,JSON.stringify(next))}
   catch{$('forgetCheck').textContent='Poistaminen epäonnistui.';return}
   favorites.delete(mark(chosenIndex));
   try{localStorage.setItem(savedKey,JSON.stringify([...favorites]))}catch{}
   mine.splice(i,1);presets.splice(chosenIndex,1);indexTerms.splice(chosenIndex,1);
   chosenIndex=lastModel=mine.length?builtins.length+Math.min(i,mine.length-1):0;variant='A';
   list();
 };
 function apply(kind){
   const [label,,,style]=presets[chosenIndex];
   const opts={...standard,span:cfg.span,manual:cfg.manual,chain:cfg.chain,...style,variant,guy:spec.guy};
   const from=kind==='line'&&lineStart&&supports(lineStart,opts.v)&&(!lineStart.insert||lineStart.insert.e.v===opts.v)?lineStart:null;
   modal.close();changeMode(kind,null,{style:opts,from,stay:true});toast(label+' valittu');
 }
 $('variants').innerHTML='ABCD'.split('').map(v=>'<button data-variant="'+v+'">'+v+'</button>').join('');
 for(const b of $$('[data-variant]'))b.onclick=()=>{variant=b.dataset.variant;display(chosenIndex,false)};
 $('whole').onclick=()=>resetCamera(false);$('detail').onclick=()=>resetCamera(true);
 $('unitPick').onclick=()=>apply('pole');$('choose').onclick=()=>apply(presets[chosenIndex][2]);
 function setSpin(on){spin=on;$('spinCam').classList.toggle('sel',spin);$('spinCam').textContent=spin?'Pysäytä':'Kierto';render()}
 $('spinCam').onclick=()=>setSpin(!spin);
 for(const [id,y,p] of [['face',0,0],['sideCam',PI/2,0],['overCam',0,1.52]]){
   $(id).onclick=()=>{yaw=y;pitch=p;setSpin(false)};
 }
 $('lampZoom').onclick=()=>{
   bounds=null;center.copy(depot.root.userData.lamp);distance=2.2;yaw=(spec.mods.lightAngle??180)*PI/180+.22;pitch=-.4;
   $('whole').classList.remove('sel');$('detail').classList.remove('sel');setSpin(false);
 };
 canvas.onpointerdown=e=>{setSpin(false);drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.012;pitch=clamp(pitch+(e.clientY-drag[1])*.01,-1.15,1.39);drag=[e.clientX,e.clientY];render()};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onwheel=e=>{e.preventDefault();distance=clamp(distance*Math.exp(e.deltaY*.0012),bounds?.085:.48,bounds?3.5:54);render()};
 canvas.ondblclick=()=>resetCamera(!zoomed);
 const obs=new ResizeObserver(render);obs.observe($('viewport'));
 const navigate=e=>{
   if(e.target===$('catalogSearch')||!['ArrowRight','ArrowLeft'].includes(e.key))return;
   const ids=$$('[data-model]').map(b=>+b.dataset.model);if(!ids.length)return;
   e.preventDefault();display(ids[(ids.indexOf(chosenIndex)+(e.key==='ArrowRight'?1:-1)+ids.length)%ids.length]);
   $('rackList').querySelector('.active')?.scrollIntoView({block:'nearest'});
 };
 modal.addEventListener('keydown',navigate);
 // A close event from a previous dialog can arrive after this one opened.
 const onClose=()=>{if(!modal.open)depot.release?.()};
 depot.release=()=>{
   alive=false;spin=false;obs.disconnect();
   modal.removeEventListener('keydown',navigate);modal.removeEventListener('close',onClose);
   if(depot.root)freeGroup(depot.root);
   depot.root=null;depot.release=null;
 };
 modal.addEventListener('close',onClose);
 list();const active=$('rackList').querySelector('.active');active?.scrollIntoView({block:'nearest'});
 setTimeout(render,350);
}
