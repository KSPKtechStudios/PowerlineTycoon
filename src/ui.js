const icons={
 views:'M3 5h18M3 12h18M3 19h18',
 snap:'M4 3v10a8 8 0 0 0 16 0V3h-5v10a3 3 0 0 1-6 0V3zM4 8h5m6 0h5',
 tune:'M3 5h6m4 0h8M3 12h12m4 0h2M3 19h2m4 0h12M9 3h4v4H9zM15 10h4v4h-4zM5 17h4v4H5z',
 camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 ruler:'M2 15L15 2l7 7L9 22zM6 11l3 3m0-6 2 2m1-5 3 3',
 tour:'M3 9l18-6-6 18-3-9zM12 12l9-9',
 section:'M2 3v18h20M3 17l5-3 5 2 8-5M4 16V6q5 5 9 2v8m0-8q4 2 8-4v7',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 cloud:'M6 19a4 4 0 0 1-1-8 7 7 0 0 1 14-1 4.5 4.5 0 0 1 0 9z',
 play:'M6 3l14 9-14 9z',
 stay:'M10 3v18M6 4h8M10 6l10 15m-10-12L4 21M2 21h5m8 0h7',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M9 19l3 3 3-3m4-10 3 3-3 3',
 copy:'M8 8h13v13H8zM16 5V3H3v13h2',
 breaker:'M12 3v18M3 6h18M5 3v3m14-3v3M5 16h14M5 13h3l5-4m3 4h3m-14-2v3m14-3v3',
 catalog:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 bolt:'M13 2 4 14h7l-1 8 10-13h-8z',
 down:'m6 9 6 6 6-6',

 pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 pause:'M7 5h3v14H7zM14 5h3v14h-3z',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6C12 12.5 12 13 12 14M12 17v.3',
 settings:'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M13 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 chev:'m6 15 6-6 6 6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',target:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',wide:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M4 4l5 5m6 6 5 5M4 20l5-5m6-6 5-5',
 map:'M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 close:'m6 6 12 12M6 18 18 6',edit:'M14 6 18 2l4 4L8 20l-5 1 1-5zM14 6l4 4',rotate:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 hand:'M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 5-3 7-7 7-3 0-5-1-7-4l-3-5c-1-2 1-3 2-2l3 3z',
 line:'M5 5v16M2 7h6m11-5v15m-3-13h6M5 7q8 6 14-3M5 11q8 6 14-3',pole:'M12 2v20M3 7h18M5 7V4m14 3V4M6 7l6 6 6-6M9 22h6',
 tx:'M5 3v18m14 0V3M2 6h20M3 17h18M8 10h8v7H8zM10 12v3m4-3v3M12 3v3',trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'m15 5 6 6-6 6m6-6H10q-7 0-7 8'
};
const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>';
for(const el of $$('[data-icon]')){
 el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));
 if(el.title)el.setAttribute('aria-label',el.title);
}
let timer=0, folded=true, lastRate=1;
function toast(message,warn=false){
 const el=$('toast');el.textContent=message;el.classList.toggle('warn',warn);el.classList.add('show');
 clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),1900);
}
function setRate(value){
 rate=value;if(rate)lastRate=rate;
 $$('[data-rate]').forEach(b=>b.classList.toggle('on',+b.dataset.rate===rate));
}
for(const b of $$('[data-rate]'))b.onclick=()=>setRate(+b.dataset.rate);

let mapPower=false,editorReturn=null,lockedRotation=false,editingBackup=null;
let effects=true,ac;
try{effects=localStorage.getItem('linjamaa.sound')!=='off'}catch{}
function sound(kind){
 if(!effects)return;
 try{
   if(!ac)ac=new AudioContext();
   if(ac.state==='suspended')ac.resume();
   const notes=kind==='build'?[370,554]:kind==='erase'?[320,208]:[600];
   notes.forEach((f,i)=>{
     const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.06;
     o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);
     g.gain.exponentialRampToValueAtTime(.034,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.14);
     o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.15);
   });
 }catch{}
}
const toolNames={survey:'Mittaus',stay:'Tuenta',look:'Kamera',pole:'Pylväs',line:'Linjaveto',tx:'Muuntamo',move:'Siirrä rakennetta',switch:'Erotinpylväs',erase:'Purku'};
const cursor=()=>editing?'grab':mode==='look'?'grab':mode==='erase'?'pointer':mode==='move'?'move':'crosshair';
const insNames={tp:'Turun Posliini',white:'Posliini',glass:'Lasi',brown:'Ruskea posliini'};
function materialName(n){
 const names=[0,1,2].map(i=>phaseName(n,i));
 return new Set(names).size===1?names[0]:'Vaihekohtaiset eristimet';
}
const wireTitle=n=>n.v===.23?'AMKA · 400 / 230 V':n.arm==='pas'?'20 kV · PAS-johto':volts(n.v)+' · Avojohto';
function lineHint(){
 if(lineStart)return 'Napsauta maata, pylvästä tai johtoa  ·  Esc päättää vedon';
 return 'Vedä pylväästä tai johdosta  ·  Shift lukitsee suunnan';
}
function hints(){
 toolPanels();slideTool();
 const texts={
   survey:'Napsauta pisteitä   ·   Askelpalautin poistaa pisteen   ·   Enter viimeistelee',
   stay:braceTarget?'Napsauta maata lisätäksesi tuen   ·   Vedä ankkuria siirtääksesi sitä   ·   Esc lopettaa':'Valitse tuettava pylväs',
   look:'WASD  Liiku    ·    F  Lähikuva    ·    U  Pylväspaja    ·    O  Kuvaustila    ·    L  Linjalento',
   line:lineHint(),tx:'Napsauta maastoa tai johtoa   ·   R kääntää   ·   Esc lopettaa',
   pole:'Sijoita maastoon tai johdolle   ·   R kääntää   ·   Esc lopettaa',
   switch:'Sijoita erotin johdolle tai maastoon   ·   R kääntää',
   move:'Valitse uusi paikka   ·   Johdot seuraavat pylvästä   ·   Esc peruu',
   erase:'Napsauta johtoa tai pylvästä   ·   Ctrl + Z kumoaa   ·   Esc lopettaa'
 };
 $('helptext').textContent=editing?'Valitse osat ja vahvista muutos   ·   Esc peruu':texts[mode];
 $('hintmini').textContent=editing?'R kääntää   ·   Esc peruu':mode==='look'?'WASD liiku   ·   F lähikuva   ·   G yleiskuva':mode==='line'?(lineStart?'Jatka napsauttamalla   ·   Esc päättää vedon':'Vedä pylväästä tai napsauta kahta paikkaa'):texts[mode];
 $('task').classList.toggle('folded',folded);
 $('task').hidden=!$('editor').hidden||mode!=='look';
 $('routebar').hidden=!lineStart&&!moving;
 $('routeLabel').textContent=moving?'Siirto  /  '+num(moving.id):lineStart?(lineStart.id?'Pylväs '+num(lineStart.id):'Alkupiste')+'  ·  '+volts(cfg.v):'';
 $('finishLine').textContent=moving?'Peruuta':'Lopeta veto';
}
function changeMode(next,edit=null,options={}){
 finishConstruction();hidePopups();const back=editingBackup;
 $('summaryCard').hidden=false;braceTarget=null;braceMoving=-1;clearBraceGhost();$('bracing').hidden=true;$('stayTool').classList.toggle('chosen',next==='stay');
 restoreEdit();cancelGesture();clearPreview();lineStart=null;moving=null;editNode=edit;editing=!!edit;mode=next;framed='';resetSurvey();$('partsFold').open=editing;
 if(back)cfg={...back};
 editingBackup=edit?{...cfg}:null;
 if(edit)Object.assign(cfg,copyStyle(edit),{stays:edit.stays});
 if(!edit&&cfg.stays&&next!=='pole'&&next!=='tx'&&next!=='switch')cfg.stays=undefined;
 if(options.style)Object.assign(cfg,options.style);
 if(next==='move')moving=options.node;
 if(next==='line'&&options.from)lineStart=options.from;
 lockedRotation=edit?!!edit.locked:!!cfg.yaw;
 normalizeStyle(next);
 $('hud').classList.remove('off');$('hiddenTip').hidden=true;$('hud').classList.toggle('editing',!['look','erase','move','stay','survey'].includes(next));
 if(!editing&&next!=='look'&&next!=='stay'&&(view.r<29||view.pitch<.21||options.from&&!options.stay||options.node)){
   const p=options.from||options.node||aimPoint(),r=next==='line'?113:next==='move'?65:68;
   flyTo(V(p.x,height(p.x,p.z)+3,p.z),r,.91,view.yaw);
 }
 $$('[data-mode]').forEach(b=>b.classList.toggle('chosen',b.dataset.mode===next));
 canvas.style.cursor=cursor();
 $('editor').hidden=['look','erase','move','stay','survey'].includes(next);$('inspect').hidden=true;$('buildInfo').hidden=false;
 if(!$('editor').hidden){
   $('eyebrow').textContent=editing?'Muokkaus  /  '+num(edit.id):'Rakentaminen';
   $('heading').textContent=editing?(edit.kind!==next?(next==='switch'?'Vaihda erottimeksi':'Vaihda muuntamoksi'):title(edit)):toolNames[next];
   form();$('editor').scrollTop=0;
 }
 hints();
}
function cancelEdit(){
 const n=editNode||moving||braceTarget;
 changeMode('look');
 if(n&&lookup.has(n.id))inspect(lookup.get(n.id));
}
function changedNode(){
 const stays=cfg.stays||undefined;
 return {...editNode,mods:cfg.mods,kind:mode,real:cfg.real||undefined,variant:cfg.real?cfg.variant:undefined,stays:mode==='tx'&&cfg.tx==='tower'?undefined:stays,arm:cfg.arm,guy:cfg.guy,pole:cfg.pole,tx:mode==='tx'?cfg.tx:undefined,yaw:cfg.yaw,finish:cfg.finish,ins:cfg.ins,locked:lockedRotation};
}
function chosen(){
 return editing?changedNode():makeNew({x:0,z:0},s.next,mode==='line'?'pole':mode);
}
function pickLabel(id,name,value){
 const b=$(id);b.innerHTML='<small>'+name+'</small><span>'+value+'</span>'+icon('down');b.title=name+' · '+value;
}
function form(){
 normalizeStyle(mode);
 const tx=mode==='tx',tower=tx&&cfg.tx==='tower',am=cfg.v===.23,sw=mode==='switch';
 const spec=chosen(),price=costOf(spec),changeCost=editing?Math.max(150,price-costOf(editNode)+150):0;
 $('presetPick').hidden=editing;
 $('variantPick').hidden=!cfg.real||cfg.real==='transformer';
 $('volt').hidden=editing;$('apply').hidden=!editing;
 $('spanbox').hidden=mode!=='line';$('rot').hidden=mode==='line';
 $('supportPick').hidden=sw;$('armPick').hidden=tower||am;
 $('finishPick').hidden=tower||am&&cfg.pole==='concrete';$('guyPick').hidden=tower;
 $('span').value=cfg.span;$('manual').checked=cfg.manual;$('chain').checked=cfg.chain;
 $('spanLabel').textContent=cfg.manual?'Yksi jänne kerrallaan':'enint. '+cfg.span+' m';
 $('span').hidden=cfg.manual;
 $('rotation').textContent='Suunta '+((Math.round(cfg.yaw*180/PI)%360+360)%360)+'°'+(!lockedRotation?' · auto':'');
 for(const b of $$('[data-v]')){b.hidden=(tx||sw)&&+b.dataset.v===.23;b.classList.toggle('sel',+b.dataset.v===cfg.v)}
 showSummary(spec);
 $('props').innerHTML='<strong>'+title(spec)+'</strong>'+(tx?volts(cfg.v)+' → 0,4 kV':wireTitle(cfg))+'<br>'+(tower?'Tiilirunko':am?'Riippukierrejohto':armName[cfg.arm]);
 pickLabel('supportPick',tx?'Muuntamo':'Rakenne',tx?({single:'Yksi pylväs',pair:'Kaksi pylvästä',tower:'Torni'})[cfg.tx]:poleName[cfg.pole]);
 pickLabel('variantPick','Versio',cfg.variant);
 pickLabel('armPick','Orsi',({kit:'Kolmio-orsi 1 200',branch:'Haaroitus',vertical:'Pystyorsi',strain:'Kiristysorsi',suspension:'Riippueristimet',wood:'Puuorsi',steel:'Teräsorsi',side:'Sivuorsi',double:'Kaksoisorsi',delta:'Kolmio-orsi',hook:'Koukut',pas:'PAS-orsi'})[cfg.arm]);
 pickLabel('finishPick',am?'Puun pinta':'Materiaalit',am?(cfg.finish==='aged'?'Harmaantunut':'Kyllästetty'):insNames[cfg.ins]);
 pickLabel('guyPick','Tuenta',cfg.stays?.length?cfg.stays.length+' tukea':guyName[cfg.guy]);
 $('costlabel').textContent=editing?'Muutostyö':mode==='line'?'Hinta / pylväs + johto':'Rakennushinta';
 $('price').textContent=s.sandbox?'Vapaa':editing?euros(changeCost):euros(price)+(mode==='line'?' + '+lineRate(cfg.v)+' €/m':'');
 if(editing){
   restoreEdit();clearPreview();
   const n=changedNode(),vis=parts.get(editNode.id);
   if(vis)vis.root.visible=false;
   const obj=makeVisual(n);scene.add(obj.root);editPreview=obj.root;
   const frameKey=n.kind==='tx'?n.tx:n.kind;
   if(frameKey!==framed){
     const focus=obj.root.position.clone();
     const high=(n.v===.23?obj.lv:obj.hv[1]).y-focus.y;
     focus.y+=tower?high*.47:n.kind==='tx'?high-3.04:high-1.42;
     flyTo(focus,tower?19.5:n.kind==='tx'?14:9.4,tower?.11:.018,n.yaw+.53);
     framed=frameKey;
   }
   for(const e of adj(n.id)){
     spans.get(edgeKey(e)).visible=false;
     const a=e.a===n.id?obj:visualOf(lookup.get(e.a)),b=e.b===n.id?obj:visualOf(lookup.get(e.b));
     editSpans.push(wireMesh(a,b,e.v,e.pas));
   }
   renderer.shadowMap.needsUpdate=true;
   const same=editNode.kind===n.kind&&['mods','guy','arm','ins','finish','yaw','tx','pole','locked','real','variant','stays'].every(k=>(n[k]??standard[k]??false)===(editNode[k]??standard[k]??false));
   $('apply').disabled=same;$('apply').textContent=same?'Ei muutoksia':'Vahvista muutos';
   $('apply').onclick=()=>{
     if(!affordable(changeCost)){toast('Kassa ei riitä muutokseen.',true);return}
     const error=legalPoint(n);if(error){toast(error,true);return}
     memo();pay(changeCost);Object.assign(editNode,n);selected=n.id;
     changeMode('look');rebuild(true);inspect(lookup.get(selected));sound('build');toast('Rakenne päivitetty');
   };
 }
 previewDirty=true;
}

function inspect(n){
 $('summaryCard').hidden=false;
 if(!n||n.kind==='farm')return;
 selected=n.id;$('nodeTag').textContent='P–'+num(n.id)+'  /  '+volts(n.v);
 $('tune').onclick=()=>openStudio(n);
 $('editor').hidden=false;$('inspect').hidden=false;$('buildInfo').hidden=true;
 $('eyebrow').textContent=(n.kind==='tx'?'Muuntamo':n.kind==='source'?'Syöttö':'Pylväs')+'  /  '+num(n.id);
 $('heading').textContent=title(n);showSummary(n);
 const live=energy.get(n.id),on=live.size>0,source=n.kind==='source',sw=n.kind==='switch';
 $('props').innerHTML='<div class="live '+(on&&!n.open?'':'dead')+'">'+(n.open?'Erotin auki':on?[...live].map(volts).join(' · '):'Jännitteetön')+'</div><strong>'+
 (n.tx==='tower'?'Tornimuuntamo':n.v===.23?'AMKA':armName[n.arm])+'</strong>'+(n.tx==='tower'?'Aumakatto':n.v===.23?guyName[n.guy]:materialName(n))+'<br>'+((topPoint(n).y-height(n.x,n.z)).toFixed(1).replace('.',','))+' m · '+adj(n.id).length+' johtoväliä';
 $('addBracing').hidden=n.tx==='tower';
 $('addBracing').onclick=()=>openBracing(n);
 $('addBracing').innerHTML=icon('stay')+'Harukset ja tukipylväät'+(n.stays?.length?' ('+n.stays.length+')':'');
 for(const id of ['edit','copy','move'])$(id).hidden=source;
 $('upgrade').hidden=n.kind!=='pole'||n.v===.23;
 $('toggleSwitch').hidden=!sw;$('toggleSwitch').textContent=n.open?'Sulje erotin':'Avaa erotin';
 $('toggleSwitch').onclick=()=>toggleSwitch(n);
 $('upgrade').onclick=()=>changeMode('tx',n);
 $('move').onclick=()=>changeMode('move',null,{node:n});
 $('copy').onclick=()=>cloneNode(n);
 $('extend').textContent=n.kind==='tx'?'Vedä AMKA':'Jatka linjaa';
 $('extend').onclick=()=>{
   const spec=copyStyle(n);
   if(n.kind==='tx')Object.assign(spec,{v:.23,arm:'wood',guy:'none'});
   if(n.kind==='source')spec.v=cfg.v===45?45:20;
   spec.yaw=0;spec.stays=undefined;changeMode('line',null,{from:n,style:spec});
 };
 $('edit').onclick=()=>changeMode(n.kind,n);$('near').onclick=()=>closeUp(n);hints();
}
function cloneNode(n){
 if(!n||n.kind==='source'||n.kind==='farm')return;
 changeMode(n.kind,null,{style:{...copyStyle(n),stays:n.stays?.map(a=>({...a}))}});toast('Kopio valittu. Napsauta uutta paikkaa.');
}
let editPreview=null,editSpans=[],framed='';
function restoreEdit(){
 if(editPreview){freeGroup(editPreview);editPreview=null;editSpans.forEach(freeGroup);editSpans=[];for(const w of spans.values())w.visible=true;renderer.shadowMap.needsUpdate=true}
 if(editNode&&parts.has(editNode.id))parts.get(editNode.id).root.visible=true;
}
function rotateOption(direction=1){
 if(!['pole','switch','tx'].includes(mode))return;
 cfg.yaw=wrapRad(cfg.yaw+PI/12*direction);lockedRotation=true;form();
}
const presets=[
 ['Kolmio-orsi 1 200','Kelo · Turun Posliini','line',{arm:'kit',ins:'tp',mods:{wood:'kelo',cap:false}}],
 ['Kuparikyllästetty','Kolmio · uusi mänty','line',{arm:'kit',ins:'tp',mods:{wood:'cu'}}],
 ['Kyllästetty mänty','Kolmio · lasi','line',{arm:'kit',ins:'glass',mods:{wood:'pine'}}],
 ['Lasiketju 20','2 × Ø175 · kiristys','line',{arm:'strain',mods:{wood:'pine',chain:true}}],
 ['Lasiketju 45','3 × Ø175 · kiristys','line',{v:45,arm:'strain',mods:{wood:'cu',chain:true}}],
 ['Kannatuspylväs','20 kV · teräsorsi','line',{real:'straight',arm:'steel'}],
 ['Kulmapylväs','20 kV · harukset','line',{real:'corner',arm:'steel',guy:'double'}],
 ['Jakelumuuntamo','20 kV · yksi pylväs','tx',{real:'transformer',arm:'steel',tx:'single'}],
 ['Haaroitusorsi','Poikittainen haara','line',{arm:'branch',ins:'brown'}],
 ['Kiristysorsi','Kiristyseristimet','line',{arm:'strain',guy:'double',ins:'glass'}],
 ['Pystyorsi','Vaiheet allekkain','line',{arm:'vertical',finish:'aged'}],
 ['Riippueristimet','45 kV · H-pylväs','line',{v:45,pole:'pair',arm:'suspension',ins:'glass',guy:'double'}],
 ['Puuorsi','Puinen taso-orsi','line',{}],
 ['Koukkuasennus','Lasi · harmaa puu','line',{arm:'hook',finish:'aged',ins:'glass'}],
 ['A-pylväs','Koukut · posliini','line',{arm:'hook',pole:'a',finish:'aged'}],
 ['Taso-orsi','Teräs · 1 100 mm','line',{arm:'steel',finish:'aged'}],
 ['PAS-johto','Päällystetty avojohto','line',{arm:'pas'}],
 ['Kaksoisorsi','Kaksi ortta','line',{arm:'double',guy:'double',ins:'brown'}],
 ['Erotinpylväs','Linjaerotin','switch',{arm:'steel',guy:'single',ins:'brown',finish:'aged'}],
 ['Pylväsmuuntamo','Kaksi pylvästä','tx',{tx:'pair',arm:'steel',ins:'glass',finish:'aged',guy:'double'}],
 ['Pylväsmuuntamo','Paisuntasäiliö','tx',{tx:'single',arm:'steel',ins:'brown',guy:'single'}],
 ['Tornimuuntamo','Tiili · peltikatto','tx',{tx:'tower'}],
 ['AMKA','Riippukierrejohto · 0,4 kV','line',{v:.23}],
 ['Portaali','45 kV · runko','line',{v:45,pole:'pair',arm:'steel',guy:'double'}]
];
function gallery(name,note,items,choose,wide=false){
 dialog(name,'<p class="subnote">'+note+'</p><div class="cardGrid">'+items.map(([a,b,spec,on],i)=>'<button data-opt="'+i+'" class="'+(on?'selected':'')+'"><div class="sample">'+portrait(spec,spec.detail)+'</div><div><b>'+a+'</b><small>'+b+'</small></div></button>').join('')+'</div>');
 modal.classList.toggle('wide',wide);
 for(const b of $$('[data-opt]'))b.onclick=()=>{modal.close();choose(+b.dataset.opt)};
}
$('catalog').onclick=()=>catalog();
$('presetPick').onclick=()=>catalog();
$('variantPick').onclick=()=>{
 const items=['A','B','C','D'].map(v=>['Versio '+v,variantNote(cfg.real,v),{...chosen(),variant:v,guy:variantGuy(cfg.real,v)},cfg.variant===v]);
 gallery('Pylväsversio','Valitse rakenne ja tuenta.',items,i=>{
   cfg.variant='ABCD'[i];if(!cfg.stays)cfg.guy=variantGuy(cfg.real,cfg.variant);
   form();hints()
 });
};
function optionsFor(name,field,items,head=false){
 const list=Object.entries(items);
 gallery(name,'Valinta näkyy heti esikatselussa.',list.map(([k,[label,info]])=>{
   const n={...chosen(),[field]:k,detail:head?'head':field==='guy'||field==='pole'?'full':undefined};
   if(field==='guy')n.stays=undefined;
   if(n.real&&(n.arm!=='steel'||n.pole!=='wood'||n.kind==='tx'&&n.tx!=='single'))n.real=null;
   if(n.arm==='hook'&&!['wood','a'].includes(n.pole)||['strain','vertical','branch','pas'].includes(n.arm)&&!['wood','concrete'].includes(n.pole)||n.arm==='kit'&&n.pole!=='wood'||n.arm==='suspension'&&n.pole!=='pair')n.arm='steel';
   return [label,info,n,cfg[field]===k];
 }),i=>{cfg[field]=list[i][0];if(field==='guy')cfg.stays=undefined;form();hints()});
}
$('supportPick').onclick=()=>{
 if(mode==='tx')optionsFor('Muuntamot','tx',{single:['Pylväsmuuntamo','Yksi puupylväs'],pair:['Pylväsmuuntamo','Kaksi puupylvästä'],tower:['Tornimuuntamo','Tiilirunko']});
 else{
   const items={wood:['Puupylväs','Yksi runko'],pair:['H-pylväs','Kaksi runkoa'],concrete:['Betonipylväs','Vaalea betoni']};
   if(cfg.v!==.23)items.a=['A-pylväs','Vinot jalat'];
   optionsFor('Pylvään rakenne','pole',items);
 }
};
$('armPick').onclick=()=>{
 const items={wood:['Puuorsi','Taso-orsi'],steel:['Teräsorsi','Taso-orsi'],side:['Sivuorsi','Yksipuolinen'],delta:['Kolmio-orsi','Keskivaihe ylempänä'],double:['Kaksoisorsi','Kaksi rinnakkain']};
 if(['pole','line'].includes(mode)&&cfg.pole==='wood')items.kit=['Kolmio-orsi 1 200','Sinkitty teräs'];
 if(['pole','line'].includes(mode)&&cfg.v===20){
   if(['wood','a'].includes(cfg.pole))items.hook=['Koukkuasennus','Ilman ortta'];
   if(['wood','concrete'].includes(cfg.pole))items.pas=['PAS-orsi','Kapea teräsorsi'];
 }
 if(['pole','line'].includes(mode)&&cfg.v===45&&cfg.pole==='pair')items.suspension=['Riippueristimet','45 kV · H-pylväs'];
 if(['pole','line'].includes(mode)&&cfg.v===20&&['wood','concrete'].includes(cfg.pole)){
   items.branch=['Haaroitusorsi','Sivuhaara'];items.strain=['Kiristysorsi','Kiristyseristimet'];items.vertical=['Pystyorsi','Vaiheet allekkain'];
 }
 optionsFor('Orsi ja kannatus','arm',items,true);
};
$('guyPick').onclick=()=>optionsFor('Harukset','guy',{none:['Ei haruksia','Vapaa ympäristö'],single:['Yksi suunta','Yksi ankkurointisuunta'],double:['Kaksi suuntaa','Molemmin puolin']});
$('finishPick').onclick=()=>{
 const scratch={...cfg};
 const group=(title,k,arr)=>'<h3>'+title+'</h3><div class="swatches">'+arr.map(([v,label,col])=>'<button data-field="'+k+'" data-value="'+v+'" class="'+(cfg[k]===v?'selected':'')+'"><i style="background:'+col+'"></i>'+label+'</button>').join('')+'</div>';
 dialog('Materiaalit',(cfg.v===.23?'':group('Eristimet','ins',[['tp','Turun Posliini','#edeee7'],['white','Posliini','#f7f4e3'],['glass','Vihreä lasi','linear-gradient(135deg,#d0fdf1,#428b82)'],['brown','Ruskea','#75442f']]))+(cfg.pole==='concrete'?'':group('Puun pinta','finish',[['normal','Kyllästetty','#ad8256'],['aged','Harmaantunut','#908b7e']]))+'<div class="dialogFooter"><button class="primary" id="setMats">Valitse</button></div>');
 for(const b of $$('[data-field]'))b.onclick=()=>{scratch[b.dataset.field]=b.dataset.value;
   if(scratch.mods)scratch.mods={...scratch.mods,...(b.dataset.field==='ins'?{pins:undefined}:{wood:undefined})};
   if(b.dataset.value==='tp')scratch.real=null;for(const c of b.parentNode.children)c.classList.toggle('selected',c===b)};
 $('setMats').onclick=()=>{modal.close();cfg=scratch;form()};
};
for(const name of ['span','manual','chain'])$(name).oninput=()=>{cfg[name]=name==='span'?+$(name).value:$(name).checked;form()};
for(const b of $$('[data-v]'))b.onclick=()=>{
 cfg.v=+b.dataset.v;
 if(lineStart&&(!supports(lineStart,cfg.v)||lineStart.insert&&lineStart.insert.e.v!==cfg.v))lineStart=null;
 clearPreview();form();hints();
};
for(const b of $$('[data-mode]')){b.dataset.key={look:1,line:2,pole:3,tx:4,erase:5,switch:6,survey:7}[b.dataset.mode];b.onclick=()=>changeMode(b.dataset.mode)}
$('catalog').dataset.key='B';
$('fold').onclick=()=>{folded=!folded;hints()};
$('rotate').onclick=()=>rotateOption();$('rotBack').onclick=()=>rotateOption(-1);
$('rotation').onclick=()=>{
 const e=editing?adj(editNode.id)[0]:null;
 cfg.yaw=e?align(towards(editNode,otherEnd(e,editNode.id))):0;lockedRotation=false;form();
};
$('close').onclick=cancelEdit;
$('finishLine').onclick=()=>moving?cancelEdit():clearLine();
$('layers').onclick=()=>{
 mapPower=!mapPower;$('layers').classList.toggle('on',mapPower);
 toast(mapPower?'Jännitteinen linja vihreällä, jännitteetön punaisella':'Tavallinen näkymä');
};
$('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true);
$('north').onclick=()=>flyTo(aimPoint(),view.r,view.pitch,0);
$('zoomIn').onclick=()=>zoom(.68);$('zoomOut').onclick=()=>zoom(1.47);
$('focus').onclick=()=>closeUp();$('aerial').onclick=()=>overview();
$('clean').onclick=()=>{changeMode('look');$('hiddenTip').classList.remove('faded');$('hud').classList.add('off');$('hiddenTip').hidden=false;setTimeout(()=>$('hiddenTip').classList.add('faded'),3000)};
function mini(toggle){$('mini').hidden=toggle===undefined?!$('mini').hidden:!toggle;$('mapBtn').classList.toggle('on',!$('mini').hidden)}
$('mapBtn').onclick=()=>mini();$('mapClose').onclick=()=>mini(false);

const modal=$('modal');
function dialog(name,contents){
 modal.classList.remove("wide","workshop");modal.scrollTop=0;keys.clear();cancelGesture();clearPreview();
 modal.innerHTML='<div class="row spread modalHead"><h2>'+name+'</h2><button class="ic" id="dismiss" title="Sulje">'+icon('close')+'</button></div>'+contents;
 $('dismiss').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
}

function help(){
 dialog('Rakentajan ohje',
 '<p><b>Mittaus (7)</b> mittaa reitin, alueen tai jänteen. Valitse Johdin ja napsauta johtoa nähdäksesi riippuman ja pienimmän maavaran. Mittaus ei muuta verkkoa.</p>'+
 '<p><b>Tartunta (N)</b> määrittää, mihin kohdistin tarttuu. Alt vapauttaa sen hetkeksi. Valitse aloituspiste ja käytä Syötä mitat -painiketta tarkkaan pituuteen ja suuntaan.</p>'+
 '<p><b>Pylväspaja (U)</b> avaa valitun pylvään. Valitse orsi tai eristin ja tarkastele osaa hiirellä. Pidä vertailupainiketta pohjassa nähdäksesi alkuperäisen. Enter asentaa ja Esc peruu.</p>'+
 '<p><b>Kuvaustila (O)</b> tallentaa rajauksen PNG-kuvaksi Enterillä. K vaihtaa maiseman valaistusta pelissä. L aloittaa linjalennon, välilyönti pysäyttää sen hetkeksi ja Esc lopettaa.</p>'+
 '<p><b>Mittaviivat (I) ja pituusprofiili (P)</b> auttavat vertaamaan korkeuksia. Valitse pylväs tai aloita linjaveto.</p>'+
 '<p><b>Mallisto</b> (B) avaa pyöriteltävät 3D-mallit. Valitse ensin malli ja sitten rakennustapa.</p>'+
 '<p><b>Tuenta</b> (T) avaa valitun pylvään tuet. Valitse harus tai tukipylväs ja napsauta sen alapään paikkaa. Voit vetää tukia ja muuttaa kiinnityskorkeutta.</p>'+
 '<p><b>Maailma</b> jatkuu kameran mukana. M avaa kartan. J vie koordinaatteihin. Luo uusi siemen napsauttamalla maailman nimeä ja valitsemalla vapaa tallennuspaikka.</p>'+
 '<p><b>Linja syntyy vetämällä tai napsauttamalla.</b> Valitse 2 ja vedä pylväästä pellolle. Napsauta seuraavaa kulmaa. Päätä veto oikealla painikkeella tai Escillä. Pääset myös alkuun valitsemalla pylvään ja painamalla Jatka linjaa.</p>'+
 '<p><b>Haarat ja lisäykset.</b> Avaa Sijoita, valitse pylväs, erotin tai muuntamo ja napsauta johdon keskikohtaa. Vedon voi aloittaa tai lopettaa vanhaan johtoon. Samalla jännitteellä siihen syntyy haarapylväs. Yhden jänteen tilassa valitset jokaisen pylvään paikan. Alt ohittaa tarttumisen. Mallia voi vaihtaa kesken vedon B-näppäimellä.</p>'+
 [['Liiku ja muuta korkeutta','WASD · Q / E'],['Kierrä / siirrä','Oikea / keskipainike'],['Lähennä osoittimeen','Rulla'],['Lähikuva / yleiskuva','F / G'],['Kamera, linja, pylväs','1 · 2 · 3'],['Muuntamo, purku, erotin','4 · 5 · 6'],['Mallit / kopioi valittu','B / C'],['Kulmalukitus 15° välein','Vaihto (Shift)'],['Käännä kumpaankin suuntaan','R / Vaihto + R'],['Kumoa / palauta','Ctrl + Z / Ctrl + Y'],['Verkon tila / kartta','V / M'],['Piilota valikot / tauko','Tab / välilyönti']].map(([a,b])=>'<div class="keyrow">'+a+'<kbd>'+b+'</kbd></div>').join('')+
 '<h3>Verkon käyttö</h3><p>Syöttöpisteestä 001 lähtevät 20 ja 45 kV:n linjat. Valitse muuntamosta Vedä AMKA, kun haluat jatkaa 0,4 kV:n verkkoa. Voit avata ja sulkea erottimen valitsemalla sen. V näyttää syötön vaikutuksen. Pelin talous ja jännitetasot ovat yksinkertaistettuja.</p>'+
 '<button class="primary" id="sourceView">Näytä syöttöpiste</button>');
 $('sourceView').onclick=()=>{modal.close();changeMode('look');inspect(s.nodes[0]);flyTo(topPoint(s.nodes[0]).clone().add(V(0,-3,0)),28,.35,.55)};
}
function loadGame(index,game){
 save();
 try{
   localStorage.setItem(slotKey(index),JSON.stringify(game));
   localStorage.setItem(MAIN+'.current',String(index));
 }catch{modal.close();toast('Selain ei salli tallentamista.',true);return}
 loadingMap=true;
 location.reload();
}
function settings(index=slot){
 const games=[0,1,2].map(i=>i===slot?s:readSlot(i));
 dialog('Asetukset ja pelit','<label class="keyrow">Grafiikka <select id="quality"><option value="fast">Kevyt</option><option value="normal">Normaali</option><option value="high">Tarkka</option><option value="ultra">4K UHD</option></select></label>'+
 '<div class="keyrow"><span id="resolution"></span><span>Piirtotarkkuus</span></div>'+
 '<label class="dial"><span>Auringonsäteet</span><output id="rayValue">'+shaftStrength+' %</output><input id="rays" type="range" min="0" max="100" value="'+shaftStrength+'"></label>'+
 '<label class="keyrow">Vähennä animaatioita<input type="checkbox" id="minimal" '+(minimal?'checked':'')+'></label>'+
 '<label class="keyrow">Työkalujen äänet<input type="checkbox" id="sounds" '+(effects?'checked':'')+'></label>'+
 '<h3>Tallennuspaikat</h3><p>'+(saving?'Peli tallentuu tähän selaimeen. Käytössä on paikka '+(slot+1)+'.':'Selain ei salli tallentamista.')+'</p>'+
 '<div class="slotList">'+games.map((g,i)=>'<button data-slot="'+i+'" class="'+(index===i?'on':'')+'">Paikka '+(i+1)+'<small>'+(g?(g.sandbox?'Vapaa':'Urakka')+' · '+g.day+' pv':'Tyhjä')+'</small></button>').join('')+'</div>'+
 (games[index]&&index!==slot?'<button class="primary full" id="loadGame">Avaa tallennus '+(index+1)+'</button>':'')+
 '<h3>Uusi peli paikkaan '+(index+1)+'</h3><p>Urakoissa on rakennuskassa ja tuloja. Vapaassa tilassa voit rakentaa ilman kustannusrajaa.</p>'+
 '<div class="seedRow"><label for="seedInput">Maailman siemen</label><input id="seedInput" type="text" maxlength="42" autocomplete="off"><button id="rollSeed" class="plain" title="Arvo uusi siemen">Arvo</button></div>'+
 '<label class="keyrow">Aloita pelkällä syöttöpisteellä <input type="checkbox" id="empty"></label>'+
 '<div class="row" style="margin-top:14px"><button class="plain grow" id="career">Urakat</button><button class="primary grow" id="free">Vapaa rakentelu</button></div>');
 $('seedInput').value=games[index]?seedOf(games[index].seed):newSeed();
 $('rollSeed').onclick=()=>{$('seedInput').value=newSeed()};
 for(const b of $$('[data-slot]')){const g=games[+b.dataset.slot];if(g){const label=document.createElement('small');label.textContent=seedOf(g.seed);b.append(label)}}
 $('minimal').onchange=e=>{minimal=e.target.checked;$('hud').classList.toggle('still',reducedMotion());try{localStorage.setItem('linjamaa.minimal',minimal?'1':'0')}catch{}};
 const showSize=()=>$('resolution').textContent=imageSize(innerWidth,innerHeight).join(' × ')+' px';
 $('quality').value=quality;showSize();
 $('rays').oninput=e=>{shaftStrength=+e.target.value;$('rayValue').textContent=shaftStrength+' %';try{localStorage.setItem('linjamaa.rays',shaftStrength)}catch{}};
 $('quality').onchange=()=>{quality=$('quality').value;try{localStorage.setItem('linjamaa.quality',quality)}catch{}resize();showSize()};
 $('sounds').onchange=()=>{effects=$('sounds').checked;try{localStorage.setItem('linjamaa.sound',effects?'on':'off')}catch{}sound('toggle')};
 for(const b of $$('[data-slot]'))b.onclick=()=>settings(+b.dataset.slot);
 if($('loadGame'))$('loadGame').onclick=()=>loadGame(index,games[index]);
 for(const id of ['career','free'])$(id).onclick=()=>{
   const sandbox=id==='free',empty=$('empty').checked;
   const seed=seedOf($('seedInput').value);
   const start=()=>loadGame(index,fresh(sandbox,empty,seed));
   if(!games[index]){start();return}
   dialog('Korvataanko tallennus '+(index+1)+'?','<p>Paikan '+(index+1)+' peli korvataan uudella.</p><div class="row"><button id="back" class="plain grow">Peruuta</button><button id="confirm" class="danger grow">Aloita uusi peli</button></div>');
   $('back').onclick=()=>settings(index);$('confirm').onclick=start;
 };
}
$('help').onclick=help;$('settings').onclick=()=>settings();
$('worldBtn').onclick=()=>settings();
$('seedName').textContent=WORLD_SEED;
document.title='Linjamaa — '+WORLD_SEED;
$('radar').onclick=e=>{
 const r=e.currentTarget.getBoundingClientRect();
 mapGo(view.x+((e.clientX-r.left)/r.width-.5)*mapRange,view.z+((e.clientY-r.top)/r.height-.5)*mapRange);
};
$('mapNear').onclick=()=>changeScale(true);$('mapFar').onclick=()=>changeScale(false);
$('homeMap').onclick=()=>mapGo(0,0);
$('radar').onwheel=e=>{e.preventDefault();changeScale(e.deltaY<0)};
function goToDialog(){
 dialog('Siirry kartalla','<p>Anna sijainti metreinä lähtöpisteestä. Itä ja pohjoinen ovat positiivisia suuntia.</p><div class="coordRow"><label>Itä<input type="number" step="any" id="east"></label><label>Pohjoinen<input type="number" step="any" id="northCoord"></label></div><div class="dialogFooter"><button class="plain" id="home">Lähtöpiste</button><button class="primary" id="travel">Siirry</button></div>');
 $('east').value=Math.round(view.x);$('northCoord').value=Math.round(-view.z);
 $('home').onclick=()=>{modal.close();mapGo(0,0)};
 $('travel').onclick=()=>{
   const x=$('east').valueAsNumber,z=-$('northCoord').valueAsNumber;
   if(!Number.isFinite(x+z)||Math.max(Math.abs(x),Math.abs(z))>1000000){$('travel').textContent='Valitse sijainti ±1 000 km';return}
   modal.close();mapGo(x,z);
 };
 for(const id of ['east','northCoord'])$(id).onkeydown=e=>{if(e.key==='Enter')$('travel').click()};
}
$('coords').onclick=goToDialog;

