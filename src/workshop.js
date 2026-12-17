// The catalogue renders the actual construction meshes, including the uploaded FBX set.
const variantGuy=(real,v)=>real!=='corner'?'none':v==='B'||v==='C'?'single':'double';
const variantNote=(real,v)=>real==='corner'?guyName[variantGuy(real,v)]:v==='B'?'Matala eristin':'Vakio-orsi';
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
function catalog(){
 dialog('Pylväsnäyttely','<div id="bench"><div id="rack"><input id="catalogSearch" type="search" aria-label="Hae rakenteita" placeholder="Hae mallia tai osaa…"><div id="rackFilters"></div><div id="rackList"></div></div>'+
 '<div id="technical"><div id="rotor"><div id="viewport"></div><div class="drawingNo" id="drawingNo"></div><div id="zoomSet"><button id="whole">Koko malli</button><button id="detail">Orsi</button><button id="lampZoom">Valaisin</button></div><div id="showAngles"><button id="face">Edestä</button><button id="sideCam">Sivulta</button><button id="overCam">Ylhäältä</button><button id="spinCam">Kierto</button></div><div class="rotateNote">Vedä ja zoomaa rullalla</div></div>'+
 '<div id="order"><div class="row spread"><button id="fav" title="Lisää suosikkeihin" aria-label="Suosikki"></button><strong class="grow" id="modelName"></strong><strong id="modelPrice"></strong></div><div id="modelInfo"></div><details id="modelSpecs"><summary>Tekniset tiedot</summary><div id="modelData"></div></details>'+
 '<div class="row" id="varRow"><span>Versio</span><div class="switch" id="variants"></div></div>'+
 '<div class="row"><button id="unitPick" class="plain grow">Sijoita pylväs</button><button class="primary grow" id="choose"></button></div></div></div></div>');
 modal.classList.add('workshop');
 if(!depot)depot=makeDepot();
 const {engine,stage,eye}=depot,canvas=engine.domElement;
 $('viewport').appendChild(canvas);
 let chosenIndex=lastModel,variant=cfg.variant||'A',zoomed=true,yaw=.44,pitch=.12,distance=1,drag=null,filter=0,spec,center=V();
 let spin=false,alive=true,bounds=null;
 const savedKey='linjamaa.favourites';
 let favorites=new Set();
 try{favorites=new Set(JSON.parse(localStorage.getItem(savedKey)||'[]'))}catch{}
 const groups=['Kaikki','20 kV','45 kV','Muuntamot','0,4 kV','★'];
 // Preserve saved stars when the product description changes.
 const mark=i=>presets[i][0]+' '+presets[i][1];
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
 const matches=i=>filter===0||filter===1&&presets[i][2]!=='tx'&&[undefined,20].includes(presets[i][3].v)||filter===2&&presets[i][3].v===45||filter===3&&presets[i][2]==='tx'||filter===4&&presets[i][3].v===.23||filter===5&&favorites.has(mark(i));
 const visible=i=>{
   const [label,desc,kind,st]=presets[i],info=[label,desc,volts(st.v||20),kind==='tx'?txName[st.tx]:poleName[st.pole||'wood'],st.mods?.lampOnly?'Katuvalo':st.v===.23?'AMKA':armName[st.arm||'wood'],st.mods?.lamp?'valaisin suurpainenatrium':'',timberName(st),insNames[st.real==='corner'?'sdi':st.ins||'white']].join(' ').toLowerCase();
   return matches(i)&&String($('catalogSearch').value||'').trim().toLowerCase().split(/\s+/).every(word=>info.includes(word));
 };
 $('catalogSearch').oninput=()=>list();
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
   const t=!range||reducedMotion()?1:1-Math.exp(-Math.min(.045,(now-previous)/1000)*12);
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
   if(resetVariant)variant='A';
   const adjustable=['corner','straight'].includes(style.real);
   spec={...standard,...style,kind:kind==='line'?'pole':kind,id:3,x:0,z:0,variant};
   if(adjustable)spec.guy=variantGuy(spec.real,variant);
   if(depot.root)freeGroup(depot.root);
   favIcon();$('lampZoom').hidden=!spec.mods?.lamp;
   $('detail').textContent=spec.v===.23?'Lähikuva':'Orsi';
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
 }
 function list(){
   $('rackFilters').innerHTML=groups.map((label,i)=>'<button data-group="'+i+'" class="'+(i===filter?'active':'')+'">'+label+'</button>').join('');
   for(const b of $$('[data-group]'))b.onclick=()=>{filter=+b.dataset.group;list()};
   $('rackList').innerHTML=presets.map(([a,b,kind,st],i)=>visible(i)?'<button data-model="'+i+'"><span class="code">'+String(i+1).padStart(2,'0')+'</span><span class="silhouette">'+portrait({...standard,...st,kind:kind==='line'?'pole':kind})+'</span><span><b>'+a+'</b><small>'+b+'</small></span><i>›</i></button>':'').join('');
   for(const b of $$('[data-model]')){b.onclick=()=>display(+b.dataset.model);b.ondblclick=()=>apply(presets[+b.dataset.model][2])}
   $('rackList').scrollTop=0;
   const first=presets.findIndex((v,i)=>visible(i));
   if(first<0){$('rackList').innerHTML='<p class="noResults">Ei osumia. Kokeile toista hakusanaa tai valitse Kaikki.</p>';$('technical').hidden=true;return}
   if(!visible(chosenIndex)){chosenIndex=first;variant='A'}
   display(chosenIndex,false);
 }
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
 modal.addEventListener('close',()=>{alive=false;spin=false;obs.disconnect();modal.removeEventListener('keydown',navigate);freeGroup(depot.root);depot.root=null},{once:true});
 list();const active=$('rackList').querySelector('.active');active?.scrollIntoView({block:'nearest'});
 setTimeout(render,350);
}
