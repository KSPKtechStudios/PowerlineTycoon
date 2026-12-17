// Elevations, sockets and part spacing are read from the same model the player sees.
const decimal=(n,d=2)=>Number(n).toFixed(d).replace('.',',');
const metric=(n,d=2)=>decimal(n,d)+' m';
const mm=n=>Math.round(n*1000).toLocaleString('fi-FI')+' mm';
function specTable(rows){
 return '<dl class="specTable">'+rows.filter(r=>r&&r[1]!==undefined).map(([label,v])=>'<div><dt>'+label+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
}
function timberName(n){
 if(n.tx==='tower')return 'Tiili';
 if(n.pole==='concrete')return 'Betoni';
 const wood=n.pole==='a'?null:n.mods?.wood;
 return ({kelo:'Keloutunut mänty',pine:'Kyllästetty mänty',cu:'Kuparikyllästetty mänty'})[wood]||(n.finish==='aged'?'Harmaantunut puu':'Kyllästetty puu');
}
function usesGlass(n,i){
 const m=n.mods||{};
 return !m.sdiChains?.[i]&&!!(m.strings?.[i]??m.chain);
}
function chainName(n,i){
 const m=n.mods||{};
 if(m.sdiChains?.[i])return 'SDI38';
 const name=n.arm==='suspension'?'Riippueristinketju':'Vetoeristinketju';
 if(!usesGlass(n,i))return name;
 const count=m.counts?.[i]||m.discs||(n.v===45?3:2);
 return name+' · '+count+' × Ø175 mm · lasi';
}
function phaseName(n,i){
 if(n.v===.23)return n.mods?.lampOnly?'Valaisin':'AMKA';
 if(n.tx!=='tower'&&['cornerArm','strain','suspension'].includes(n.arm))return chainName(n,i);
 const pin=n.mods?.pins?.[i]||n.ins;
 if(n.real&&n.real!=='transformer'&&(!pin||pin==='white'))return 'SDI38';
 return insNames[pin]||'Posliini';
}
function structureNote(n){
 if(n.tx==='tower')return 'Tornimuuntamossa muuntaja on rakennuksen sisällä. Keskijännitejohto päättyy kattotelineeseen.';
 if(n.kind==='tx')return 'Pylväsmuuntamo on koko rakenne. Muuntaja on sen pylväisiin kiinnitetty laite.';
 if(n.v===.23)return n.mods?.lampOnly?'Valaisinpylväs ilman AMKA-johtoa.':'AMKA on pienjänniteverkon riippukierrejohto. Tämän pelin jännitetaso on 400/230 V.';
 if(n.kind==='switch')return 'Erotinpylvään linjaerotin yhdistää tai erottaa johto-osuudet pelin verkossa.';
 return ({
  hook:'Koukkulinjassa yksi eristin on latvatapilla ja kaksi pylvään sivuilla eristinkoukuissa. Rakenteessa ei ole poikkiortta.',
  cornerArm:'Kulmaorsi kantaa sivulle suuntautuvia eristimiä. Ketjujen päissä olevia vetopyöräkannattimia kutsutaan pelissä myös vekapyöriksi.',
  strain:'Kiristysorren molemmilla puolilla on erilliset eristimet. Vaiheen päät yhdistää johdinlenkki eli jomppi.',
  suspension:'Portaalipylvään kahden jalan välissä on orsi, josta eristinketjut riippuvat.',
  branch:'Runkolinja jatkuu ylemmällä orrella. Poikittaisen haaran eristimet ovat alempana omalla orrellaan.',
  vertical:'Vaiheet ovat päällekkäin kolmella erillisellä sivuorrella.',
  double:'Kaksoisorrella sama vaihe tukeutuu kahteen peräkkäiseen eristimeen.',
  kit:'Kolmio-orren keskimmäinen orsitappi on laitimmaisia ylempänä.',
  delta:'Vaiheet muodostavat kolmion. Keskimmäinen vaihe on kahta muuta ylempänä.',
  pas:'Kapealla taso-orrella on lyhyt tappijako. PAS tarkoittaa päällystettyä avojohtoa.',
  side:'Sivuorrella kaikki kolme vaihetta ovat samalla puolella pylvästä.'
 })[n.arm]||'Taso-orren kolme vaihetta ovat vierekkäin. Tappijako tarkoittaa vierekkäisten orsitappien välimatkaa.';
}
function describeModel(n,root){
 const {hv,lv,armPitch,armWidth,footToTop}=root.userData,m=n.mods||{},am=n.v===.23,tower=n.tx==='tower';
 const points=am?[lv]:hv,top=Math.max(...points.map(p=>p.y));
 const draft=studio?.draft===n;
 const linked=draft||lookup.get(n.id)===n?adj(n.id).filter(e=>e.v===20):[];
 const coatings=new Set(linked.map(e=>draft?proposedPas(e):!!e.pas));
 const coated=linked.length?coatings.has(true):isPas(n);
 const clear=am&&!root.userData.runs?'Ei johtoa':am?'AMKA-riippukierrejohto':coatings.size>1?'Paljas + päällystetty avojohto':coated?'Päällystetty avojohto (PAS)':'Paljas avojohto · Al';
 const pair=n.kind==='source'||n.kind==='tx'&&n.tx==='pair'||n.kind==='pole'&&n.pole==='pair';
 const count=tower?0:pair||n.pole==='a'?2:1,items=supportList(n);
 const brief=[['Jännitetaso',n.kind==='source'?'20 / 45 kV':n.kind==='tx'?volts(n.v)+' / 0,4 kV':volts(n.v)],
   ['Runkomateriaali',timberName(n)],[am&&!root.userData.runs?'Pylvään latva':'Ylin johdin',metric(am&&!root.userData.runs?footToTop:top)],!am&&['L1–L3 vaakaväli¹',metric(Math.abs(hv[2].x-hv[0].x))]];
 const main=[brief[0],['Johto',clear],brief[1],count&&['Runkoja',count+' kpl'],
   footToTop&&(!am||root.userData.runs)&&['Pylvään latva',metric(footToTop)],brief[2],
   ['Haruksia',items.filter(a=>a.type==='wire').length+' kpl'],['Tukipylväitä',items.filter(a=>a.type==='prop').length+' kpl']];
 if(m.wood&&n.pole!=='a'&&n.pole!=='concrete'&&!tower)main.push(['Rungon pituus',metric(footToTop*1.18)],['Latvahattu',m.cap===false?'Ei':'Kyllä']);
 if(m.lamp)main.push(['Katuvalo','SON-T · 100 W'],['Valopiste',metric(root.userData.lamp.y)],['Varren ulottuma',metric(m.lightArm??2.3)],['Varren suunta',(m.lightAngle??180)+'°']);
 const rollers=root.children.filter(c=>c.geometry.userData.fitting==='roller').length;
 if(rollers)main.push(['Vetopyöräkannattimia',rollers+' kpl'],['Vetosuunta',m.pull==='right'?'Oikealle':'Vasemmalle']);
 if(root.userData.runs)main.push(['AMKA-kannattimia',root.userData.runs+' kpl']);
 if(n.kind==='tx')main.push(['Pienjännitelähtö',metric(lv.y)]);
 const head=am?(root.userData.runs?[['Kiinnitys','Kannatin'],...root.userData.rack.slice(0,root.userData.runs).map((p,i)=>['AMKA '+(i+1),metric(p.y)])]:[['AMKA','Ei asennettu']]):
   [['Rakenne',tower?'Kattoteline':armName[n.arm]],!tower&&n.arm!=='hook'&&['Orsimateriaali',n.arm==='wood'?'Puu':m.dark?'Teräs, tumma':'Teräs'],
    armWidth&&['Orren pituus',mm(armWidth)],armPitch&&['Tappijako',mm(armPitch)],brief[3],
    ['Liitosten korkeusero',mm(Math.max(...hv.map(a=>a.y))-Math.min(...hv.map(a=>a.y)))]];
 if(!am){
   const spans=hv.slice(1).map((p,i)=>mm(p.distanceTo(hv[i])));
   head.push(['Liitosväli L1–L2',spans[0]],['Liitosväli L2–L3',spans[1]]);
   if(root.userData.branchHV)root.userData.branchHV.forEach((p,i)=>head.push(['Haara L'+(i+1)+' · '+chainName(n,i),metric(p.y,3)]));
   if(root.userData.backHV)head.push(['Jomppeja',root.userData.backHV.length+' kpl']);
   if(n.arm==='hook'&&!tower)head.push(['Latvatappi','1 kpl'],['Eristinkoukkuja','2 kpl']);
 }
 if(n.arm==='kit'&&!am&&!tower){
   const pins=root.userData.pinSeats;
   if(pins)head.push(['Uloimpien tappien väli',mm(pins[2].x-pins[0].x)],
     ['Tappien korkeusero L2–L1',mm(pins[1].y-pins[0].y)],['Tappien korkeusero L2–L3',mm(pins[1].y-pins[2].y)]);
 }
 let table='<p>'+structureNote(n)+'</p><h3>Rakenne</h3>'+specTable(main)+'<h3>'+(am?'Ripustus':n.arm==='hook'?'Koukut ja latvatappi':'Orsi ja mitat')+'</h3>'+specTable(head);
 if(!am){
   table+='<h3>Vaiheet · korkeus maasta</h3>'+specTable(hv.map((p,i)=>['L'+(i+1)+' · '+phaseName(n,i),metric(p.y,3)]));
   if([0,1,2].some(i=>phaseName(n,i)===insNames.tp))table+=specTable([['Tappieristimen korkeus','175 mm'],['Sidonta','Sivusidonta']]);
   if([0,1,2].some(i=>phaseName(n,i)==='SDI38'||n.arm==='branch'&&m.sdiChains?.[i])){
     table+='<p>SDI38 on vetoholkilla varustettu posliininen tappieristin. Osanäyttelyn mitat kuvaavat pelimallia.</p>';
     if(n.v===45||m.sdiChains?.some(Boolean)&&['branch','strain','suspension','cornerArm'].includes(n.arm))
       table+='<p>SDI38 tässä kokoonpanossa on pelin vapaa sovitus.</p>';
   }
   table+='<p>¹ Johtimien kiinnityspisteiden vaakaväli pylvään etukuvassa. Korkeudet mitataan maanpinnasta pylvään keskeltä.</p>';
 }
 table+='<p>Mitat ovat tämän pelimallin mittoja. Rakennevalinnat ja sähköiset ominaisuudet on yksinkertaistettu peliä varten.</p>';
 return {brief:specTable(brief),table};
}
// Orthographic front projection of the actual wire contacts. Keep X and Y
// at identical scale and offset the labels for vertically stacked phases.
function phaseDrawing(hv){
 const xs=hv.map(p=>p.x),ys=hv.map(p=>p.y);
 const left=Math.min(...xs),bottom=Math.min(...ys);
 const w=Math.max(...xs)-left,h=Math.max(...ys)-bottom;
 const scale=Math.min(232/(w||.01),106/(h||.01));
 const p=hv.map(a=>[160+(a.x-left-w/2)*scale,87-(a.y-bottom-h/2)*scale]);
 const first=160-w*scale/2,last=160+w*scale/2;
 const marks=p.map(([x,y],i)=>{
   const vertical=h>w,dx=vertical?25:0,dy=vertical?4:-13;
   return '<path d="M'+x+' '+y+' V170" stroke="#719aaf" stroke-dasharray="3 4"/>'+
    '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#ffb766" stroke="#0d1d28" stroke-width="2"/>'+
    '<text x="'+(x+dx)+'" y="'+(y+dy)+'">L'+(i+1)+'</text>';
 }).join('');
 const span=w*scale>75?'<path stroke="#bce6ed" d="M'+first+' 163 H'+last+' M'+first+' 158 v10 M'+last+' 158 v10"/>':'';
 return '<figure class="sectionDrawing"><figcaption>Liitoskohdat edestä</figcaption><svg viewBox="0 0 320 198" role="img" aria-label="Vaiheiden sijainti edestä ja vaakasuora leveys '+mm(w)+'">'+
   '<polyline points="'+p.map(a=>a.join(',')).join(' ')+'" stroke="#8acdcc" fill="none" stroke-dasharray="4 4"/>'+marks+span+
   '<text x="160" y="188">Leveys '+mm(w)+'</text></svg></figure>';
}
function openSheet(n){
 if(!n)return;
 const root=lookup.get(n.id)===n?parts.get(n.id)?.root:null,model=root||makeVisual(n).root;
 const data=describeModel(n,model);
 const figure=n.v===.23?'':phaseDrawing(model.userData.hv);
 dialog(title(n),'<div class="sheetLayout"><div class="sheetVisual"><div class="sheetHero">'+portrait(n)+'<div>'+structureArt(n)+'</div><strong>'+volts(n.v)+'   /   '+(n.v===.23?n.mods?.lampOnly?'Valaisinpylväs':'AMKA':n.tx==='tower'?'Tornimuuntamo':armName[n.arm])+'</strong></div>'+figure+'</div><div class="sheetText">'+data.table+'</div></div>');
 modal.classList.add('wide');
 if(!root)freeGroup(model);
}
function showSummary(n){
 $('outline').innerHTML=portrait(n);$('sheet').onclick=()=>openSheet(n);
}
const photoJobs=new Map(),pictureCache=new Map();
let pictureId=0,pictureStage=null,busyPhoto=false;
function portrait(spec,detail='head'){
 const n={...standard,...spec,kind:spec.kind==='line'?'pole':spec.kind||'pole',id:3,x:0,z:0,yaw:0,stays:undefined};
 const key=JSON.stringify([detail,n.pole,n.arm,n.v,n.tx,n.kind,n.real,n.variant,n.ins,n.finish,n.mods,n.guy]);
 const old=pictureCache.get(key);
 if(old)return '<img alt="" src="'+old+'">';
 const id='picture'+(++pictureId);
 if(!photoJobs.has(key))photoJobs.set(key,{n,detail,ids:[]});
 photoJobs.get(key).ids.push(id);
 if(!busyPhoto){busyPhoto=true;requestAnimationFrame(paintPortrait)}
 return '<span class="modelShot" id="'+id+'">'+(detail==='pin'?'<span class="developing" aria-label="Ladataan lähikuvaa"></span>':structureArt(n,true))+'</span>';
}
function paintPortrait(){
 busyPhoto=false;
 for(const [key,job] of photoJobs){
   photoJobs.delete(key);
   const els=job.ids.map($).filter(Boolean);
   if(!els.length)continue;
   // Draw a studio photograph of the actual mesh once per configuration.
   let root,isolated;
   try{
     if(!pictureStage){
       pictureStage=makeDepot();
       pictureStage.engine.setPixelRatio(1);
       pictureStage.engine.setSize(400,320,false);
       pictureStage.stage.children.find(o=>o.isGridHelper||o.isLineSegments)?.removeFromParent();
     }
     const {stage,engine,eye}=pictureStage,n=job.n;
     if(job.detail==='pin'&&['tp','sdi'].includes(n.ins)){
       isolated=partModel(n.ins,{value:-.55});
       root=isolated.root;stage.add(root);
     }else{
       root=makeVisual(n,n.v===.23&&!n.mods?.lampOnly?n.mods?.amka||1:0).root;root.position.set(0,0,0);stage.add(root);
     }
     const bounds=isolated?null:modelFrame(root,n,job.detail);
     const angle=job.detail==='pin'?.77:n.mods?.lamp?.62:n.arm==='branch'||n.arm==='strain'?.68:.33;
     const axis=V(Math.sin(angle),job.detail==='full'||job.detail==='pin'?.14:-.14,Math.cos(angle)).normalize();
     eye.aspect=1.25;eye.updateProjectionMatrix();
     if(isolated){
       const {x,y,z}=isolated.size;
       eye.position.copy(axis).multiplyScalar(Math.max(y*2.08,Math.hypot(x,z)*1.69));eye.lookAt(0,0,0);
     }else{
       eye.position.copy(bounds.center).addScaledVector(axis,fitModel(bounds,axis,eye.aspect));eye.lookAt(bounds.center);
     }
     engine.shadowMap.needsUpdate=true;engine.render(stage,eye);
     const src=engine.domElement.toDataURL('image/png');
     pictureCache.set(key,src);if(pictureCache.size>100)pictureCache.delete(pictureCache.keys().next().value);
     for(const el of els)el.innerHTML='<img alt="" src="'+src+'">';
   }catch(e){console.warn('Esikatselu',e)}
   finally{if(isolated)isolated.dispose();else freeGroup(root)}
   if(photoJobs.size){busyPhoto=true;requestAnimationFrame(paintPortrait)}
   break;
 }
}
