const euros=n=>Math.round(n).toLocaleString('fi-FI')+' €', metres=n=>n>=1000?(n/1000).toLocaleString('fi-FI',{maximumFractionDigits:2})+' km':Math.round(n)+' m';
const volts=v=>v===.23?'0,4 kV':v+' kV',dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const num=id=>String(id).padStart(3,'0');
const fresh=(sandbox=false,empty=false,seed=WORLD_SEED)=>{
 const nodes=[-90,-45,0,45,90].map((z,i)=>({x:0,z,id:i+1,v:20,kind:i===1?'switch':i?'pole':'source',pole:i===4?'a':i?'wood':'pair',arm:i===2?'wood':i>=3?'hook':'steel',guy:i===1?'single':'none',yaw:0,finish:i>2?'aged':'normal',ins:i===3?'glass':'white'}));
 Object.assign(nodes[2],{real:'corner',variant:'A',guy:'double',arm:'steel'});
 Object.assign(nodes[3],{arm:'kit',ins:'tp',mods:{wood:'kelo',cap:false}});
 const edges=nodes.slice(1).map(n=>({a:n.id-1,b:n.id,v:20,length:45,cost:0}));
 return {version:3,seed:seedOf(seed),nodes:empty?nodes.slice(0,1):nodes,edges:empty?[]:edges,base:empty?0:180,cash:125000,next:6,day:1,elapsed:0,mission:0,sandbox};
};
let saveReady=false;
let s=loadedGame||fresh(),saving=true,rate=1,selected=s.nodes.find(n=>n.id===3)?.id||1,mode='look',editing=false;
let lookup=new Map(),parts=new Map(),spans=new Map(),energy=new Map(),daily=0,total=0;
let loadingMap=false;
const historyBack=[],historyNext=[], snapshot=()=>JSON.stringify(s);
function save(){
 if(loadingMap||!saveReady)return;
 try{localStorage.setItem(SAVE,JSON.stringify({...s,seed:WORLD_SEED,cameraView:{...(opening?.from||studio?.from||view)}}));saving=true}catch{saving=false}

}
function memo(anchor=null){
 historyBack.push({data:snapshot(),anchor});if(historyBack.length>45)historyBack.shift();historyNext.length=0;
}
function undo(redo=false){
 const from=redo?historyNext:historyBack,to=redo?historyBack:historyNext;
 if(!from.length)return;
 const oldDay=s.day,oldTime=s.elapsed,earned=s.earned||0;
 const entry=from.pop();
 to.push({data:snapshot(),anchor:lineStart?.id||null});s=JSON.parse(entry.data);s.day=oldDay;s.elapsed=oldTime;
 s.cash=Math.max(0,s.cash+earned-(s.earned||0));s.earned=earned;
 const current=mode,anchor=entry.anchor,braceId=braceTarget?.id;
 changeMode('look');selected=null;rebuild();
 if(['line','pole','tx','erase','switch'].includes(current)){
   changeMode(current);
   if(current==='line'&&anchor){
     const n=lookup.get(anchor);
     if(n&&n.kind!=='farm'&&supports(n,cfg.v))lineStart=n;
     hints();
   }
 }
 if(current==='stay'&&lookup.has(braceId))openBracing(lookup.get(braceId),true);
 toast(redo?'Tehty uudelleen':'Viimeisin työ kumottu');
}
const prices={wood:780,a:1410,pair:1590,concrete:1280,single:9300,tower:28900};
const poleName={wood:'Puupylväs',a:'A-pylväs',pair:'Portaalipylväs',concrete:'Betonipylväs'},txName={single:'Pylväsmuuntamo · 1 pylväs',pair:'Pylväsmuuntamo · 2 pylvästä',tower:'Tornimuuntamo'};
const armName={cornerArm:'Kulmaorsi',kit:'Kolmio-orsi',branch:'Haaroitusorsi',vertical:'Pystyjärjestys',strain:'Kiristysorsi',suspension:'Riippueristinketjut',hook:'Koukut ja latvatappi',double:'Kaksoisorsi',pas:'PAS-kannatusorsi',wood:'Puinen taso-orsi',steel:'Teräksinen taso-orsi',side:'Sivuorsi',delta:'Kolmio-orsi'},guyName={none:'Ei haruksia',single:'Yksi harus',double:'Kaksi harusta'};
const realName={straight:'Kannatuspylväs',corner:'Kulmapylväs',transformer:'Pylväsmuuntamo'};
const title=n=>n.mods?.lampOnly?'Valaisinpylväs':n.real?realName[n.real]+(n.real==='transformer'?'':' '+n.variant):n.kind==='switch'?'Erotinpylväs':n.kind==='source'?'Syöttöpiste':n.kind==='tx'?txName[n.tx]:n.kind==='farm'?'Pihapiiri':poleName[n.pole];
function costOf(n){
 const base=(n.mods?.lamp?480:0)+(n.kind==='switch'?4150:n.kind==='tx'?(n.tx==='pair'?15400:prices[n.tx]):prices[n.pole]);
 if(n.kind==='tx'&&n.tx==='tower')return base+(n.v===45?2800:0);
 return base+(n.stays?.reduce((p,a)=>p+(a.type==='wire'?145:420),0)||0)+(n.v===.23?-140:({wood:0,steel:110,branch:590,cornerArm:620,vertical:225,strain:415,suspension:980,side:230,delta:280,kit:330,hook:60,double:310,pas:195})[n.arm])+(n.v===45?440:0)+({none:0,single:145,double:270})[n.guy];
}
const isPas=n=>n.v===20&&(n.mods?.coating?n.mods.coating==='pas':n.arm==='pas');
const lineRate=v=>v===.23?7:v===20?(isPas(cfg)?17:13):23;
const affordable=cost=>s.sandbox||s.cash>=cost;
const pay=cost=>{if(!s.sandbox)s.cash-=cost};
function edgeLive(e){
 const a=lookup.get(e.a),b=lookup.get(e.b);
 return !!(energy.get(e.a)?.has(e.v)&&!a.open&&a.kind!=='farm'||energy.get(e.b)?.has(e.v)&&!b.open&&b.kind!=='farm');
}
function electrify(){
 energy=new Map();const adj=new Map(),queue=[];
 for(const n of lookup.values()){energy.set(n.id,new Set());adj.set(n.id,[])}
 for(const e of s.edges){adj.get(e.a).push([e.b,e.v]);adj.get(e.b).push([e.a,e.v])}
 function add(id,v){const set=energy.get(id);if(!set.has(v)){set.add(v);queue.push([id,v])}}
 add(1,20);add(1,45);
 for(let i=0;i<queue.length;i++){
   const [id,v]=queue[i],n=lookup.get(id);
   if(n.kind==='tx'&&v!==.23)add(id,.23);
   if(n.kind==='farm'||n.kind==='switch'&&n.open)continue;
   for(const [b,w] of adj.get(id))if(w===v)add(b,w);
 }
 let revenue=0,live=0,lv=0,main=0;
 total=0;
 for(const e of s.edges){
   total+=e.length;
   if(edgeLive(e)){
     live+=e.length;
     if(e.v===.23)lv+=e.length;if(e.v===45)main+=e.length;
     revenue+=e.length*(e.v===.23?1.32:e.v===20?1.07:1.55);
   }
 }
 const tx=s.nodes.filter(n=>n.kind==='tx'&&energy.get(n.id).has(n.v)).length;
 const clients=farms.filter(n=>energy.get(n.id).has(.23)).length;
 const lights=s.nodes.filter(n=>n.mods?.lamp&&Math.abs(nearRoad(n.x,n.z))<=16&&energy.get(n.id).size).length;
 const pas=s.edges.reduce((sum,e)=>sum+(e.v===20&&e.pas&&edgeLive(e)?e.length:0),0);
 const upkeep=9*(s.nodes.length-1)+total*.065;
 daily=Math.round(revenue+tx*195+clients*160+28*lights-upkeep);
 return {live,lv,main,tx,clients,revenue,lights,pas,upkeep};
}
function contracts(stats){
 const ext=Math.max(0,stats.live-s.base);
 return [
   ['Pellonreunan jatko','Jatka jännitteistä linjaa yhteensä 100 metriä.',ext,100,6500,'m'],
   ['Muuntamo mäelle','Kytke valitsemasi muuntamo 20 tai 45 kV:n linjaan.',stats.tx,1,9200,'kpl'],
   ['Riippukierrejohto','Vedä muuntamolta 0,4 kV:n AMKA-linjaa vähintään 80 metriä.',stats.lv,80,7800,'m'],
   ['Uusi runkolinja','Rakenna syöttöpisteestä 150 metriä 45 kV:n verkkoa.',stats.main,150,15500,'m'],
   ['Särkilahden verkko','Kasvata jännitteinen verkko kilometrin mittaiseksi.',stats.live,1000,25000,'m'],
   ['Valot kylätielle','Lisää neljä katuvaloa jännitteisiin pylväisiin enintään 16 m päähän maantien keskilinjasta.',stats.lights,4,12500,'kpl'],
   ['Metsätaival','Rakenna tai vaihda 250 metriä jännitteistä 20 kV:n johtoa PAS-johdoksi.',stats.pas,250,18500,'m'],
   ['Kylän liittymät','Tuo sähkö kolmelle tilalle AMKA-johdolla.',stats.clients,3,20000,'kpl']
 ];
}
function missionUI(stats,award){
 const jobs=contracts(stats);
 let paid=0;
 while(!s.sandbox&&award&&s.mission<jobs.length&&jobs[s.mission][2]+.001>=jobs[s.mission][3]){
   paid+=jobs[s.mission++][4];
 }
 if(paid){s.cash+=paid;setTimeout(()=>toast('Urakka valmis  ·  +'+euros(paid)),1000)}
 const job=jobs[s.mission],done=!job||s.sandbox;
 $('mission').textContent=s.sandbox?'Vapaa rakentelu':done?'Kaikki urakat valmiit':'Urakka '+(s.mission+1)+' / '+jobs.length;
 $('reward').textContent=done?'':'+'+euros(job[4]);$('taskName').textContent=done?'Särkilahden verkko':job[0];
 $('taskText').textContent=done?metres(stats.live)+' jännitteistä linjaa  ·  '+stats.tx+' muuntamoa':job[1];$('taskFoot').hidden=done;
 if(!done){
   $('bar').style.width=100*clamp(job[2]/job[3],0,1)+'%';
   $('done').textContent=Math.min(job[3],Math.floor(job[2]+.001))+' / '+job[3]+' '+job[5];
 }
}
function counters(){
 $('cash').textContent=s.sandbox?'∞ €':euros(s.cash);
 $('length').textContent=metres(total);$('numPoles').textContent=s.nodes.length;
 $('gain').textContent=s.sandbox?'Vapaa rakentelu':(daily>0?'+':'')+euros(daily)+' / pv';
 $('gain').style.color=daily<0&&!s.sandbox?'#ffb49a':'';
 $('date').textContent='Päivä '+s.day;
 $('undo').disabled=!historyBack.length;$('redo').disabled=!historyNext.length;
}
const pasMat=new T.MeshStandardMaterial({color:0x101113,roughness:.78,metalness:0});
const cableMat=new T.MeshStandardMaterial({color:0xcbd1d7,roughness:.31,metalness:.62});
const amkaMat=new T.MeshStandardMaterial({color:0x242729,roughness:.78});
const strandMat=new T.MeshStandardMaterial({color:0x45484b,roughness:.63});
const ghostMat=new T.MeshBasicMaterial({color:0xffd048,transparent:true,opacity:.66,depthWrite:false}),errorMat=new T.MeshBasicMaterial({color:0xfb5334,transparent:true,opacity:.7,depthWrite:false});
// A gently twisted highlight follows the local tube circumference. The
// conductor distance is in metres, independent of span length. Fade the
// grooves before they alias into noise on the map or in oblique shots.
function aluminiumStrands(shader){
 const vary='varying vec2 vConductor;\n';
 shader.vertexShader='attribute float strandMetres;\n'+vary+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n vConductor=vec2(strandMetres,uv.y);');
 shader.fragmentShader=vary+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   float pitchStrand=vConductor.y*12.0-vConductor.x*39.0;
   float coverage=(1.-smoothstep(.15,.55,fwidth(pitchStrand)))*(1.-smoothstep(3.,10.,vViewPosition.z));
   vec3 tangentStrand=dFdx(vViewPosition)*dFdy(vConductor.x)-dFdy(vViewPosition)*dFdx(vConductor.x);
   tangentStrand*=inversesqrt(max(1.e-20,dot(tangentStrand,tangentStrand)));
   float groove=cos(6.2831853*pitchStrand);
   diffuseColor.rgb*=1.-coverage*.24*pow(.5-.5*groove,4.);
   normal=normalize(normal+.29*coverage*sin(6.2831853*pitchStrand)*tangentStrand);
 `);
}
function makeReadable(mat){
 mat.customProgramCacheKey=()=>mat===cableMat?'silver-strands':'covered-wire';
 mat.onBeforeCompile=shader=>{
   skyReflection(shader);
   if(mat===cableMat)aluminiumStrands(shader);
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float dep = -(modelViewMatrix * vec4(position,1.)).z;
    transformed += normal * min(0.25, max(0.,dep-9.)*.00066);`);
 };
}
makeReadable(cableMat);makeReadable(pasMat);makeReadable(amkaMat);
// A fixing exists only where a low-voltage span terminates. The unused
// seats remain available to line previews without drawing loose hardware.
function rackSize(n){
 return Math.max(0,...adj(n.id).filter(e=>e.v===.23).map(e=>e.runs||1));
}
function makeVisual(n,runs=0){
 const stays=n.stays||(!n.real&&n.guy!=='none'?supportList(n):null);
 const source={...n,runs,guy:stays?'none':n.guy};
 const raw=n.real?makeRealPole(source):makePole(source);
 if(stays?.length&&n.tx!=='tower')addStays(raw,n,stays.filter(a=>!isOriginalStay(n,a)));
 streetLights.mount(raw,n);
 raw.userData.runs=runs;
 const root=batch(raw);root.position.set(n.x,height(n.x,n.z),n.z);root.rotation.y=n.yaw||0;
 root.updateMatrixWorld(true);
 root.userData.id=n.id;
 const hv=root.userData.hv.map(v=>v.clone().applyMatrix4(root.matrixWorld)),lv=root.userData.lv.clone().applyMatrix4(root.matrixWorld);
 return {root,hv,lv,...extraEyes(root.userData,root.matrixWorld),key:JSON.stringify(n)+'/'+runs};
}
function visualOf(n){
 return n.kind==='farm'?{lv:n.service,hv:[]}:parts.get(n.id)
}
function topPoint(n){const p=visualOf(n);return n.v===.23||n.kind==='farm'?p.lv:p.hv[1]}
function extraEyes(data,matrix){
 const info={};
 for(const k of ['branchHV','backHV','rack'])if(data[k])info[k]=data[k].map(p=>p.clone().applyMatrix4(matrix));
 return info;
}
function headsFacing(a,b){
 const h=a.hv;
 if(!a.branchHV&&!a.backHV)return h;
 const lateral=h[2].clone().sub(h[0]);lateral.y=0;lateral.normalize();
 const dir=b.hv[1].clone().sub(h[1]);dir.y=0;dir.normalize();
 if(a.branchHV&&Math.abs(lateral.dot(dir))>Math.SQRT1_2)return a.branchHV;
 if(a.backHV&&dir.z*lateral.x-dir.x*lateral.z<0)return a.backHV;
 return h;
}
function spansBetween(a,b,v,runs=1){
 if(v===.23)return Array.from({length:a.rack&&b.rack?runs:1},(_,i)=>[a.rack?.[i]||a.lv,b.rack?.[i]||b.lv]);
 const left=headsFacing(a,b),right=headsFacing(b,a).slice();
 if(left[0].distanceToSquared(right[2])+left[2].distanceToSquared(right[0])<left[0].distanceToSquared(right[0])+left[2].distanceToSquared(right[2]))right.reverse();
 return left.map((p,i)=>[p,right[i]]);
}
function hanging(a,b,v,count,offset=0,phase=0){
 const d=Math.hypot(b.x-a.x,b.z-a.z),sag=clamp(d*d*(v===.23?.00079:.00057),.085,3.8);
 const side=V(b.z-a.z,0,a.x-b.x).normalize(),points=[];
 for(let i=0;i<=count;i++){
   const t=i/count,p=a.clone().lerp(b,t);
   p.y-=sag*4*t*(1-t);
   if(offset){
     const theta=t*d*PI*2/1.04+phase;
     p.addScaledVector(side,Math.cos(theta)*offset);p.y+=Math.sin(theta)*offset;
   }
   points.push(p);
 }
 return points;
}
function wireMesh(a,b,v,pas=false,runs=1){
 const group=new T.Group();
 function add(path,radius,mat,faces=6){
   const curve=new T.CatmullRomCurve3(path);
   const tube=closedTube(curve,path.length-1,radius,faces);
   if(mat===cableMat){
     const u=tube.attributes.uv,length=curve.getLength(),distance=new Float32Array(u.count);
     for(let i=0;i<distance.length;i++)distance[i]=u.getX(i)*length;
     tube.setAttribute('strandMetres',new T.BufferAttribute(distance,1));
   }
   group.add(new T.Mesh(tube,mat));
 }
 for(const [u,w] of spansBetween(a,b,v,runs)){
   if(v===.23){
     add(hanging(u,w,v,22),.025,amkaMat,8);
     for(let i=0;i<3;i++)add(hanging(u,w,v,Math.ceil(u.distanceTo(w)*7.5),.022,i*PI*2/3),.011,i===1?strandMat:amkaMat,4);
   }else add(hanging(u,w,v,24),pas?.019:v===45?.016:.012,pas?pasMat:cableMat,10);
 }
 scene.add(group);return group;
}
const edgeKey=e=>e.a+'-'+e.b+'-'+e.v+(e.pas?'-pas':'');
function rebuild(award=false){
 finishConstruction();profileCache=null;
 refreshHouses(view.x,view.z,true);
 lookup=new Map([...s.nodes,...farms].map(n=>[n.id,n]));
 for(const [id,p] of parts)if(!lookup.has(id)){freeGroup(p.root);parts.delete(id)}
 const dirty=new Set();
 for(const n of s.nodes){
   const prev=parts.get(n.id),runs=rackSize(n);
   if(prev&&prev.key===JSON.stringify(n)+'/'+runs)continue;
   freeGroup(prev?.root);
   const p=makeVisual(n,runs);parts.set(n.id,p);scene.add(p.root);dirty.add(n.id);
 }
 const keep=new Set();
 for(const e of s.edges){
   const key=edgeKey(e);
   keep.add(key);
   if(!spans.has(key)||dirty.has(e.a)||dirty.has(e.b)||spans.get(key).userData.runs!==e.runs){
     freeGroup(spans.get(key));
     const g=wireMesh(visualOf(lookup.get(e.a)),visualOf(lookup.get(e.b)),e.v,e.pas,e.runs);g.userData.runs=e.runs;g.userData.wire=key;spans.set(key,g);
   }
 }
 for(const [k,g] of spans)if(!keep.has(k)){freeGroup(g);spans.delete(k)}
 const cleared=[...s.nodes,...farms],corridors=[...s.edges];
 for(const post of s.nodes){
   for(const a of supportList(post)){
     const id='support'+cleared.length;
     cleared.push({id,x:post.x+a.dx,z:post.z+a.dz,kind:'support'});
     corridors.push({a:post.id,b:id,v:.23});
   }
 }
 clearTrees(cleared,corridors);
 renderer.shadowMap.needsUpdate=true;
 missionUI(electrify(),award);counters();save();
}


const standard={mods:undefined,stays:undefined,real:null,variant:'A',v:20,pole:'wood',arm:'wood',guy:'none',tx:'single',yaw:0,span:50,ins:'white',finish:'normal',manual:false,chain:true};
let cfg={...standard,real:'straight',arm:'steel'};
let lineStart=null,editNode=null,ghostCopies=[],wirePreview=null,moving=null,hovered=null,hoverWire=null,pinnedEdge=null;
const ghostCache=new Map();
const copyStyle=n=>({mods:n.mods,real:n.real||null,variant:n.variant||'A',v:n.v,pole:n.kind==='pole'?n.pole:'wood',arm:n.arm,ins:n.ins||'white',finish:n.finish||'normal',guy:n.guy,tx:n.tx||'single',yaw:n.yaw||0});
function normalizeStyle(kind){
 if(kind==='tx'&&cfg.tx==='tower')cfg.stays=undefined;
 if(cfg.real&&(cfg.v!==20||cfg.pole!=='wood'||cfg.arm!=='steel'||(cfg.real==='transformer'?(kind==='switch'||kind==='pole'||kind==='line'||cfg.tx!=='single'):(kind==='tx'||kind==='switch'))))cfg.real=null;
 if(cfg.arm==='kit'&&(cfg.v===.23||cfg.pole!=='wood'||kind==='tx'||kind==='switch'))cfg.arm='steel';
 if(['cornerArm','strain'].includes(cfg.arm)&&(cfg.v===.23||!['wood','concrete'].includes(cfg.pole)||kind==='tx'||kind==='switch'))cfg.arm='steel';
 if(['branch','vertical'].includes(cfg.arm)&&(cfg.v!==20||!['wood','concrete'].includes(cfg.pole)||kind==='tx'||kind==='switch'))cfg.arm='steel';
 if(cfg.arm==='suspension'&&(cfg.v!==45||cfg.pole!=='pair'||kind==='tx'||kind==='switch'))cfg.arm='steel';
 if((kind==='tx'||kind==='switch')&&cfg.v===.23)cfg.v=20;
 if(kind==='switch'||kind==='tx')cfg.pole='wood';
 if(cfg.v===.23&&cfg.pole==='a')cfg.pole='wood';
 if(cfg.arm==='hook'&&(cfg.v!==20||!['wood','a'].includes(cfg.pole)||kind==='tx'||kind==='switch'))cfg.arm='steel';
 if(cfg.arm==='pas'&&(cfg.v!==20||!['wood','concrete'].includes(cfg.pole)||kind==='tx'||kind==='switch'))cfg.arm='steel';
}
function legalPoint(n){
 if(!n||!Number.isFinite(n.x)||!Number.isFinite(n.z))return 'Valitse paikka maastosta.';
 if(Math.abs(nearRoad(n.x,n.z))<(n.tx==='tower'&&n.kind==='tx'?5.4:3.3))return 'Siirrä rakennetta tien sivuun.';
 if(farms.some(f=>Math.abs(n.x-f.x)<10&&Math.abs(n.z-f.z)<11))return 'Siirrä rakennetta kauemmas talosta.';
 if(s.nodes.some(t=>t.id!==n.id&&dist(n,t)<(t.kind==='tx'||n.kind==='tx'?6:4)))return 'Tässä on jo pylväs. Valitse se tai siirry kauemmas.';
 return '';
}
function supports(n,v){
 if(!n?.id)return true;
 if(n.kind==='farm')return v===.23;
 if(n.kind==='source')return v!==.23;
 return v===.23||n.v===v;
}
const adj=id=>s.edges.filter(e=>e.a===id||e.b===id);
const otherEnd=(e,id)=>lookup.get(e.a===id?e.b:e.a);
const towards=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const wrapRad=r=>Math.atan2(Math.sin(r),Math.cos(r));
function align(yaw,base=0){
 const d=wrapRad(yaw-base);
 return base+(d>PI/2?d-PI:d< -PI/2?d+PI:d);
}
// Rotate a copied layout into the new bearing. Existing map anchors are
// intentionally world-relative when editing a pole already in the ground.
function turnedStays(items,angle){
 if(!items)return;
 const c=Math.cos(angle),s=Math.sin(angle);
 return items.map(a=>({...a,dx:a.dx*c+a.dz*s,dz:a.dz*c-a.dx*s}));
}
function makeNew(p,id,kind='pole',yaw=cfg.yaw){
 return {id,x:p.x,z:p.z,kind,mods:cfg.mods,stays:turnedStays(cfg.stays,yaw-cfg.yaw),real:cfg.real||undefined,variant:cfg.real?cfg.variant:undefined,pole:cfg.pole,arm:cfg.arm,guy:cfg.guy,v:cfg.v,tx:kind==='tx'?cfg.tx:undefined,yaw,finish:cfg.finish,ins:cfg.ins,locked:mode!=='line'&&!!cfg.yaw};
}
function spanProblem(a,b,v){
 const len=dist(a,b);if(len<5)return 'Pylväät ovat liian lähellä toisiaan.';
 if(len>100.01)return 'Jänne on yli 100 m. Lisää välipylväs.';
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const f of farms){
   if(f.id===b.id||f.id===a.id)continue;
   const u=clamp(((f.x-a.x)*dx+(f.z-a.z)*dz)/(len*len),0,1);
   if(Math.hypot(f.x-a.x-dx*u,f.z-a.z-dz*u)<7.8)return 'Talo on reitillä. Kierrä se kulmapylväällä.';
 }
 if(surfaceRoute(a,b,v)>(v===.23?4.65:7.15))return 'Maasto nousee johdon kohdalla. Lyhennä pylväsväliä.';
 return '';
}
function bend(n,next,v){
 if(n.kind!=='pole'||n.locked||n.v!==v)return n;
 const connected=adj(n.id).filter(e=>e.v===v);
 if(connected.length>1)return n;
 let yaw=towards(n,next);
 if(connected.length){
   const back=otherEnd(connected[0],n.id);
   yaw+=wrapRad(towards(back,n)-yaw)/2;
 }
 return {...n,yaw:align(yaw,n.yaw)};
}
function overlaps(prev,n,v,omit=null){
 return s.edges.some(e=>{
   if(e.v!==v||e===omit)return false;
   const a=e.a===prev.id||e.b===prev.id?prev:e.a===n.id||e.b===n.id?n:null;
   if(!a)return false;
   const b=otherEnd(e,a.id),c=a===n?prev:n;
   return ((b.x-a.x)*(c.x-a.x)+(b.z-a.z)*(c.z-a.z))>dist(a,b)*dist(a,c)*.996;
 });
}
// Find support positions along a straight run. Preserve spacing when avoiding a road or a roof.
function routePoints(a,b,d,yaw){
 const max=cfg.span,count=cfg.manual?1:Math.ceil(d/max-1e-8);
 if(count<=1)return [];
 const from=t=>makeNew({x:mix(a.x,b.x,t/d),z:mix(a.z,b.z,t/d)},s.next+1,'pole',yaw);
 let first;
 for(let segments=count;segments<=count+2;segments++){
   const rows=[],step=d/segments;
   let prev=0,ok=true;
   for(let i=1;i<segments;i++){
     const target=i*step,min=Math.max(prev+5,d-(segments-i)*max),high=Math.min(prev+max,d-(segments-i)*5);
     let choice;
     for(let j=0;j<=32&&!choice;j++){
       const t=clamp(target+(j%2?-1:1)*Math.ceil(j/2),min,high);
       if(high+.0001>=min&&!legalPoint(from(t)))choice=t;
     }
     if(!choice)ok=false;
     prev=choice||target;rows.push(from(prev));
   }
   if(ok)return rows;
   first=first||rows;
 }
 return first;
}
function design(a,b){
 if(!a||!b)return {error:'Valitse rakennuspaikka.'};
 if(!supports(a,cfg.v)||!supports(b,cfg.v))return {error:cfg.v===.23?'Valitse AMKA-lähdöksi muuntamo tai pylväs.':'Tässä on eri jännite. Vaihda linjan jännitettä.'};
 const d=dist(a,b);
 if(d>1600)return {error:'Yksi veto voi olla 1,6 km. Jatka uudesta pisteestä.'};
 if(a.insert&&a.insert.e===b.insert?.e)return {error:'Tällä välillä on jo johto.'};
 for(const [end,other] of [[a,b],[b,a]])if(end.insert){
   const {e,reason}=end.insert;
   if(!s.edges.includes(e)||e.v!==cfg.v)return {error:'Valitse uusi liittymiskohta.'};
   if(reason)return {error:reason};
   const u=lookup.get(e.a),v=lookup.get(e.b);
   if(other.id===e.a||other.id===e.b||Math.abs((v.x-u.x)*(other.x-end.x)+(v.z-u.z)*(other.z-end.z))>dist(u,v)*d*.996)
     return {error:'Samaan suuntaan kulkee jo linja.'};
 }
 if(d<5)return {error:'Vedä linjaa vähintään 5 metriä.'};
 if(a.id&&b.id&&s.edges.some(e=>e.v===cfg.v&&((e.a===a.id&&e.b===b.id)||(e.a===b.id&&e.b===a.id))))return {error:'Tämä johto on jo rakennettu.'};
 if(b.kind==='farm'&&adj(b.id).length)return {error:'Tällä talolla on jo liittymä.'};
 const yaw=align(towards(a,b)),nodes=[],edges=[],updates=[],chain=[],splits=[];
 let cost=0,reason='';
 const mid=routePoints(a,b,d,yaw);
 const path=[a,...mid,b];
 for(let i=0;i<path.length;i++){
   const p=path[i];
   let n;
   if(p===a&&a.id||p===b&&b.id){
     n=bend(p,p===a?b:a,cfg.v);
     if(n!==p)updates.push(n);
   }else{
     n=makeNew(p,s.next+nodes.length,'pole',p.insert?.n.yaw??yaw);
     if(p.insert){
       const {e,edges:halves}=p.insert;
       splits.push({e,n,edges:[{...halves[0],b:n.id},{...halves[1],a:n.id}]});
     }
     reason=reason||legalPoint(n);
     nodes.push(n);cost+=costOf(n);
   }
   if(i){
     const prev=chain[i-1],len=dist(prev,n);
     const runs=cfg.v===.23&&n.kind!=='farm'&&prev.kind!=='farm'?(cfg.mods?.amka||1):1;
     const wirePrice=Math.round(len*lineRate(cfg.v)*runs);
     reason=reason||spanProblem(prev,n,cfg.v);
     if(!reason&&overlaps(prev,n,cfg.v))reason='Samaan suuntaan kulkee jo linja.';
     edges.push({a:prev.id,b:n.id,v:cfg.v,length:len,cost:wirePrice,runs,pas:isPas(cfg)});cost+=wirePrice;
   }
   chain.push(n);
 }
 return {nodes,edges,updates,chain,splits,cost,length:d,error:reason||(!affordable(cost)?'Kassa ei riitä.':'')};
}
function insertion(hit,point,kind){
 const e=hit?.edge;
 if(!e||!point||e.a<0||e.b<0||!supports({id:1,kind,v:cfg.v},e.v)||e.v!==cfg.v)return null;
 const a=lookup.get(e.a),b=lookup.get(e.b),t=hit.t??.5;
 const pos={x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)},n=makeNew(pos,s.next,kind,align(towards(a,b),cfg.yaw));
 const reason=legalPoint(n)||spanProblem(a,n,e.v)||spanProblem(n,b,e.v);
 return {n,e,reason,edges:[{...e,b:n.id,length:dist(a,n),cost:Math.round(e.cost*t)},{...e,a:n.id,length:dist(n,b),cost:e.cost-Math.round(e.cost*t)}]};
}
function placeOne(p,insert=null,kind=mode){
 if(!p)return;
 const n=insert?.n||makeNew(p,s.next,kind),cost=costOf(n),reason=insert?.reason||legalPoint(n);
 if(reason||!affordable(cost)){toast(reason||'Kassa ei riitä.',true);return}
 memo();pay(cost);s.nodes.push(n);s.next++;selected=n.id;
 if(insert)s.edges.splice(s.edges.indexOf(insert.e),1,...insert.edges);
 rebuild(true);constructionMotion([n],insert?.edges||[]);clearPreview();
 toast(title(n)+(insert?' lisätty linjaan':' rakennettu')+(s.sandbox?'':'  ·  −'+euros(cost)));
 return n;
}
function commitLine(a,b){
 const plan=design(a,b);
 if(plan.error){toast(plan.error,true);return false}
 memo(a.id);pay(plan.cost);
 for(const cut of plan.splits)s.edges.splice(s.edges.indexOf(cut.e),1,...cut.edges);
 s.next+=plan.nodes.length;s.nodes.push(...plan.nodes);s.edges.push(...plan.edges);
 for(const n of plan.updates)Object.assign(lookup.get(n.id),n);
 for(const n of plan.chain)if(n.mods?.lampOnly){
   const placed=lookup.get(n.id)||n;placed.mods={...placed.mods,lampOnly:false};
 }
 const end=plan.chain[plan.chain.length-1];
 selected=end.kind==='farm'?a.id||null:end.id;
 rebuild(true);constructionMotion(plan.nodes,plan.edges);clearPreview();
 const on=plan.edges.every(edgeLive);
 toast(metres(plan.length)+'  ·  '+(on?'Linja käytössä':'Jännitteetön linja')+(s.sandbox?'':'  ·  −'+euros(plan.cost)));
 lineStart=cfg.chain&&end.kind!=='farm'?lookup.get(end.id):null;
 hints();return true;
}
function erase(hit){
 const n=hit?.node,e=hit?.edge;
 if(!e&&(!n||n.kind==='farm'||n.kind==='source')){toast('Valitse purettava pylväs, muuntamo tai johdin.',true);return}
 memo();
 const gone=e?[e]:s.edges.filter(x=>x.a===n.id||x.b===n.id);
 const refund=Math.round(.35*(gone.reduce((a,x)=>a+(x.cost||0),0)+(e?0:costOf(n))));
 s.edges=s.edges.filter(x=>!gone.includes(x));if(!e)s.nodes=s.nodes.filter(x=>x!==n);
 pay(-refund);selected=null;clearPreview();rebuild();toast((e?'Johto purettu':title(n)+' purettu')+(s.sandbox?'':'  ·  +'+euros(refund)));
}
const lineOk=new T.LineBasicMaterial({color:0xffe47a,depthTest:false,transparent:true,opacity:.94}),lineNo=new T.LineBasicMaterial({color:0xff6945,depthTest:false,transparent:true,opacity:.92});
const previewColors=new T.BufferAttribute(new Float32Array(50000),3).setUsage(T.DynamicDrawUsage);
const silverPreview=new T.Color(0xe4ecf1),darkPreview=new T.Color(0x17191b);
lineOk.color.set(0xffffff);lineOk.vertexColors=true;
const previewLines=new T.LineSegments(new T.BufferGeometry(),lineOk);
const strokeBuffer=new T.BufferAttribute(new Float32Array(50000),3).setUsage(T.DynamicDrawUsage);
previewLines.geometry.setAttribute('color',previewColors);
previewLines.geometry.setAttribute('position',strokeBuffer);
previewLines.frustumCulled=false;previewLines.renderOrder=10;previewLines.visible=false;scene.add(previewLines);
let strokeCount=0,ghostCount=0,hiddenDrag=null;
function clearPreview(){
 workPoint=null;profileDraft=null;
 clearBraceGhost();
 for(let i=0;i<ghostCount;i++)ghostCopies[i].visible=false;
 ghostCount=strokeCount=0;previewLines.visible=false;hovered=hoverWire=null;
 if(hiddenDrag){
   const p=parts.get(hiddenDrag);if(p)p.root.visible=true;
   for(const e of adj(hiddenDrag)){const g=spans.get(edgeKey(e));if(g)g.visible=true}
   hiddenDrag=null;
 }
 $('measure').hidden=true;
}
function ghostAt(n,bad=false,runs=n.v===.23&&!n.mods?.lampOnly?(n.mods?.amka||1):0){
 const key=[runs,JSON.stringify(n.mods),n.stays?JSON.stringify(n.stays):'',n.real,n.variant,n.kind,n.arm,n.pole,n.guy,n.tx,n.v,n.ins,n.finish,n.open].join('.');
 let proto=ghostCache.get(key);
 if(!proto){
   proto=makeVisual(n,runs).root;ghostCache.set(key,proto);
   if(ghostCache.size>14){
     const first=ghostCache.keys().next().value;
     freeGroup(ghostCache.get(first));ghostCache.delete(first);
   }
 }
 let g=ghostCopies[ghostCount++];
 if(!g){g=new T.Group();scene.add(g);ghostCopies.push(g)}
 const detailed=dist(n,camera.position)<36;
 if(g.userData.source!==proto||g.userData.detailed!==detailed){
   g.clear();g.userData.source=proto;g.userData.detailed=detailed;
   for(const child of proto.children){
     if(child.userData.level===(detailed?-1:1))continue;
     const part=new T.Mesh(child.geometry,ghostMat);
     if(child.userData.level===1){part.matrixAutoUpdate=false;part.matrix.copy(child.matrix)}
     g.add(part);
   }
 }
 for(const p of g.children)p.material=bad?errorMat:ghostMat;
 g.visible=true;g.position.set(n.x,height(n.x,n.z),n.z);g.rotation.y=n.yaw||0;g.updateMatrixWorld(true);
 return {...extraEyes(proto.userData,g.matrixWorld),hv:proto.userData.hv.map(p=>p.clone().applyMatrix4(g.matrixWorld)),lv:proto.userData.lv.clone().applyMatrix4(g.matrixWorld)};
}
function markerAt(p){
 const el=$('measure');
 const maxX=innerWidth-el.offsetWidth-12,maxY=innerHeight-el.offsetHeight-12;
 el.style.left=clamp(p.x+20>maxX?p.x-el.offsetWidth-20:p.x+20,8,maxX)+'px';
 el.style.top=clamp(p.y+20>maxY-56?p.y-18-el.offsetHeight:p.y+20,8,maxY)+'px';
}
function measure(p,label,bad=false){
 const el=$('measure');el.hidden=false;el.classList.toggle('bad',!!bad);
 if(el.textContent!==label)el.textContent=label;
 markerAt(p);
}
function guide(a,b,v,bad,runs=1,pas=isPas(cfg)){
 const tint=v===.23||pas?darkPreview:silverPreview;
 for(const [u,w] of spansBetween(a,b,v,runs)){
   const path=hanging(u,w,v,10);
   for(let j=1;j<path.length;j++){
     for(const p of [path[j-1],path[j]]){
       previewColors.setXYZ(strokeCount,tint.r,tint.g,tint.b);
       strokeBuffer.setXYZ(strokeCount++,p.x,p.y,p.z);
     }
   }
 }
 previewLines.geometry.setDrawRange(0,strokeCount);strokeBuffer.needsUpdate=previewColors.needsUpdate=true;
 previewLines.material=bad?lineNo:lineOk;previewLines.visible=true;
}
function showPlan(a,b,mouse){
 const plan=design(a,b),bad=!!plan.error;
 if(plan.chain){
   const models=plan.chain.map((n,i)=>{
     const original=lookup.get(n.id);
     if(!original)return ghostAt(n,bad,cfg.v===.23?Math.max(plan.edges[i-1]?.runs||1,plan.edges[i]?.runs||1):0);
     const vis=visualOf(original);
     if(original===n||original.yaw===n.yaw)return vis;
     // Preview a bend at its final sockets without changing the saved pole.
     const matrix=new T.Matrix4().makeRotationY(n.yaw);
     matrix.setPosition(vis.root.position);
     const data=vis.root.userData;
     return {...extraEyes(data,matrix),hv:data.hv.map(p=>p.clone().applyMatrix4(matrix)),lv:data.lv.clone().applyMatrix4(matrix)};
   });
   profileDraft={plan,models};
   for(const cut of plan.splits){
     const obj=models[plan.chain.indexOf(cut.n)];
     for(const id of [cut.e.a,cut.e.b])guide(obj,visualOf(lookup.get(id)),cut.e.v,bad,cut.e.runs,!!cut.e.pas);
   }
   for(let i=1;i<models.length;i++)guide(models[i-1],models[i],cfg.v,bad,plan.edges[i-1]?.runs);
 }
 const count=plan.nodes?.length;
 const label=plan.chain?metres(plan.length)+'  ·  '+(count===1?'1 pylväs':count+' pylvästä')+(s.sandbox?'':'  ·  '+euros(plan.cost)):'';
 measure(mouse,label+(bad?(label?'\n':'')+plan.error:plan.splits.length?'\nLiitä johtoon  ·  '+volts(cfg.v):b.snap?'\n'+b.snap:b.id?'\n'+(b.model?.name||title(b))+'  '+(b.id>0?num(b.id):''):''),bad);
}
function ghostInsert(ins,bad){
 const v=ghostAt(ins.n,bad,ins.e.v===.23?ins.e.runs||1:0);
 for(const id of [ins.e.a,ins.e.b])guide(v,visualOf(lookup.get(id)),ins.e.v,bad,ins.e.runs,!!ins.e.pas);
}
function movePlan(p,preview){
 if(!moving||!p)return null;
 const n={...moving,x:p.x,z:p.z};
 const links=adj(n.id),neighbors=links.filter(e=>e.v===n.v).map(e=>otherEnd(e,n.id));
 if(!n.locked&&n.kind==='pole'&&neighbors.length&&neighbors.length<=2){
   const dir=towards(neighbors[0],n);
   // Bisect the incoming and outgoing *travel* bearings. Using two
   // outgoing bearings turned a straight pole through 90° on a move.
   n.yaw=align(dir+(neighbors.length===2?wrapRad(towards(n,neighbors[1])-dir)*.5:0),n.yaw);
 }
 let reason=legalPoint(n),extra=0;
 const edges=links.map(e=>{
   const other=otherEnd(e,n.id),d=dist(n,other);
   reason=reason||spanProblem(n,other,e.v)||(overlaps(n,other,e.v,e)?'Johdot menisivät päällekkäin.':'');
   const more=Math.round(Math.max(0,d-e.length)*(e.pas?17:e.v===20?13:e.v===45?23:7)*(e.runs||1));extra+=more;
   return {...e,length:d,cost:e.cost+more};
 });
 const cost=150+extra;
 if(!affordable(cost))reason=reason||'Kassa ei riitä siirtoon.';
 if(preview){
   parts.get(n.id).root.visible=false;hiddenDrag=n.id;
   const obj=ghostAt(n,!!reason,rackSize(n));
   for(const e of edges){spans.get(edgeKey(e)).visible=false;guide(obj,visualOf(otherEnd(e,n.id)),e.v,!!reason,e.runs,!!e.pas)}
 }
 return {n,edges,reason,cost};
}
function moveTo(p){
 const plan=movePlan(p,false);
 if(!plan||plan.reason){toast(plan?.reason||'Valitse paikka maastosta.',true);return}
 const n=moving;
 if(dist(n,plan.n)>.15){
   memo();pay(plan.cost);Object.assign(n,plan.n);adj(n.id).forEach((e,i)=>Object.assign(e,plan.edges[i]));
   rebuild(true);toast(title(n)+' siirretty');
 }
 changeMode('look');inspect(n);
}
function toggleSwitch(n){
 memo();n.open=!n.open;rebuild(true);inspect(n);toast(n.open?'Erotin avattu':'Erotin suljettu');
}

