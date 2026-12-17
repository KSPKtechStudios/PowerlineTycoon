assert.ok(opening);frame(1);frame(20);
assert.equal(s.nodes.length,5);assert.equal(total,180);
console.log('Startup',s.nodes.length,farms.length,parts.size);
const music=audioTracks.find(p=>p.src===gameMedia.music),tick=audioTracks.find(p=>p.src===gameMedia.tick),click=audioTracks.find(p=>p.src===gameMedia.click);
assert.ok(audioTracks.every(p=>p.paused&&p.volume<=.13));
events.pointerdown[0]();assert.ok(music.loop&&!music.paused);
events.click[0]({target:{closest:()=>$('settings')}});assert.equal(click.playCount,1);
const pressSettings={button:0,detail:1,target:{closest:()=>$('settings')}};
events.pointerdown[0](pressSettings);events.click[0](pressSettings);assert.equal(click.playCount,2);
mixer.step(100,true);mixer.step(200,true);mixer.step(500,true);assert.equal(tick.playCount,2);
mixer.step(510,false);assert.ok(tick.paused);
$('silence').click();assert.ok(music.paused&&audioTracks.every(p=>p.volume===0));
$('silence').click();assert.ok(!music.paused);
assert.ok([gameMedia.field,gameMedia.trail,gameMedia.sand,gameMedia.forest].every(uri=>uri.startsWith('data:image/jpeg;base64,/9j/')));
console.log('Embedded textures, audio levels, playback gating, mute and repeat cadence passed');
const beforeTitle={...opening.from},startElapsed=s.elapsed;
assert.ok(opening);frame(47);frame(103);
assert.equal(s.elapsed,startElapsed);assert.ok(camera.view.enabled);
save();assert.deepEqual(JSON.parse(localStorage.getItem(SAVE)).cameraView,beforeTitle);
$('playGame').click();assert.ok(!opening&&!camera.view.enabled);assert.deepEqual(view,beforeTitle);
assert.ok(scene.getObjectByName('Maantie'));
const laneOffset=c=>Math.abs(nearRoad(c.position.x,c.position.z));
traffic.setDensity(2);traffic.tick(.04,1);
const vehicles=traffic.cars.children.filter(c=>c.visible);assert.ok(vehicles.length>=4);
for(const c of vehicles)assert.ok(Math.abs(laneOffset(c)-1.57)<.08);
const v0=vehicles[0],z0=v0.position.z;
traffic.tick(.08,0);assert.equal(v0.position.z,z0);
traffic.tick(.08,1);assert.notEqual(v0.position.z,z0);
traffic.setDensity(0);traffic.tick(.08,1);assert.equal(traffic.cars.visible,false);
traffic.setDensity(1);
console.log('Opening, saved camera, stopped clock, asphalt and moving/paused traffic passed');
$('cashButton').click();assert.ok(modal.open&&modal.innerHTML.includes('Metsätaival'));
assert.ok(!/NaN|undefined/.test(modal.innerHTML));modal.close();
const initialCash=s.cash;
changeMode('line',null,{style:{...standard,arm:'steel'},from:lookup.get(3)});
$('wirePas').click();assert.ok(isPas(cfg));assert.equal(lineRate(20),17);
startView();mouse={x:625,y:350};previewDirty=false;
showPlan(lineStart,{x:52,z:0},mouse);
assert.ok(profileDraft.plan.edges.every(e=>e.pas));
const beatCount=tick.playCount;
frame(550);frame(900);assert.equal(tick.playCount,beatCount+2);
const nightWire=previewColors.getX(0);
$('wireAl').click();assert.equal(lineRate(20),13);
clearPreview();showPlan(lineStart,{x:52,z:0},mouse);assert.ok(previewColors.getX(0)>nightWire);
assert.ok(profileDraft.plan.edges.every(e=>!e.pas));
cancelGesture();assert.ok(tick.paused);
gesture={type:'line',moved:true,start:lookup.get(3)};mouse={x:625,y:350};
frame(910);assert.equal(tick.playCount,beatCount+3);
cancelGesture();changeMode('look',null,{style:{...standard,real:'straight',arm:'steel'}});assert.ok(tick.paused);last=0;previewStamp=0;
console.log('Pointer deduplication, click-to-click and drag sounds, PAS previews and prices passed');
function closedSurface(name,g){
 const p=g.attributes.position.array,idx=g.index.array,ids=[],v=new Map(),edges=new Map();
 for(let i=0;i<p.length;i+=3){
   const key=p[i]+','+p[i+1]+','+p[i+2];
   if(!v.has(key))v.set(key,v.size);
   ids.push(v.get(key));
 }
 function edge(a,b){
   if(a===b)return;
   const key=Math.min(a,b)*v.size+Math.max(a,b),balance=(edges.get(key)||0)+(a>b?1:-1);
   if(balance)edges.set(key,balance);else edges.delete(key);
 }
 for(let i=0;i<idx.length;i+=3){
   const a=ids[idx[i]],b=ids[idx[i+1]],c=ids[idx[i+2]];
   edge(a,b);edge(b,c);edge(c,a);
 }
 assert.equal(edges.size,0,'Open edges at '+name);
}
const original=makeRealPole.unit();
const sdi38=original.insulator;
assert.equal(sdi38.name,'Eristin_Valk');
assert.equal(sdi38.index.count,688*3);assert.equal(original.clip.index.count,100*3);
assert.equal(sdi38.attributes.position.count,582);
const closedSDI=makeRealPole.forDisplay(sdi38);
assert.equal(closedSDI.index.count,(688+2*16)*3);
closedSurface('SDI38',closedSDI);
assert.equal(sdi38.index.count,688*3);
for(const k of ['position','normal']){
 const src=sdi38.attributes[k].array,view=closedSDI.attributes[k].array;
 assert.ok(src.every((n,i)=>n===view[i]));
}
assert.ok(sdi38.index.array.every((n,i)=>n===closedSDI.index.array[i]));
closedSurface('Pidike',original.clip);
for(const arm of ['wood','steel','side','double','kit','hook','pas','delta','vertical','strain','branch','suspension','cornerArm']){
 const options={...standard,id:21,kind:'pole',arm,x:0,z:0,pole:arm==='suspension'?'pair':'wood',v:arm==='suspension'?45:20,ins:'sdi',mods:{sdiChains:[true,true,true]}};
 const pole=makePole(options);
 const heads=pole.children.filter(p=>p.geometry===sdi38);
 assert.equal(pole.children.filter(p=>p.geometry===original.clip).length,heads.length);
 assert.ok(heads.length>=3,arm+' SDI38 '+heads.length);
 for(const p of heads){assert.ok(!p.material.transparent&&p.material.depthWrite);assert.equal(p.material.side,T.DoubleSide)}
}
console.log('SDI38 watertight mesh, depth writes and 13 arm configurations passed');
const sourceUnits=makeRealPole.unit();
for(const [id,title] of partCatalog){
 const m=partModel(id,{value:0});
 assert.ok(m.faces>0&&m.size.toArray().every(v=>isFinite(v)&&v>0),title);
 assert.ok(new T.Box3().setFromObject(m.root,true).getCenter(V()).length()<.0001);
 if(id==='sdi'){
   assert.equal(m.faces,788);assert.equal(m.root.children.length,2);
   assert.equal(m.root.children[0].geometry,closedSDI);
   assert.equal(m.root.children[1].geometry,sourceUnits.clip);
 }
 for(const mesh of m.root.children){
   const shader={...T.ShaderLib.standard,uniforms:{}};
   mesh.material.onBeforeCompile(shader);assert.ok(shader.fragmentShader.includes('rStudio'));
 }
 m.dispose();
}
openParts();assert.ok(partDialog.open);assert.ok($('partSource').textContent.includes('SM_Pylvas_20kV.fbx'));
$('partPick1').click();assert.ok($('partSource').textContent.includes('posliinieristin_20kV.glb'));
$('partTop').click();$('partSpin').click();$('partTone').click();$('partSave').click();
partDialog.onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal($('partName').textContent,'Vetoeristinketju');
$('leavePart').click();partDialog.onclose();assert.ok(!partDialog.open);
console.log('Eight imported part assemblies, studio lighting, orbit tools and image export passed');
const sampleRoot=new T.Group();
for(const [key,count] of Object.entries({kelo:105584,cu:92404,pine:64098,cap:3702,tp:84476,disc:62080,stay:30568})){
 const item=fitting(sampleRoot,key,key==='disc'?fitting.glass:fitting.tp);
 assert.equal(item.geometry.index.count,count*3);assert.equal(item.material.transparent,false);
 closedSurface(key,item.geometry);
}
for(const real of ['corner','straight','transformer'])for(const variant of 'ABCD'){
 const root=makeRealPole({...s.nodes[2],real,variant,guy:'none'});
 assert.ok(root.userData.footToTop>10);
 if(real!=='transformer'){
   assert.equal(root.userData.armPitch,1.1);
   const stock=REAL_DATA[real][variant];
   for(const name of ['Eristin_Valk','Pidike']){
     const g=root.children.find(c=>c.geometry.name===name).geometry;
     const src=REAL_DATA.pieces[stock.body.find(id=>REAL_DATA.pieces[id][0]===name)];
     const raw=atob(src[1]),indices=atob(src[2]);
     assert.equal(g.index.count*2,indices.length);
     assert.equal(g.attributes.position.count*12,raw.length);
     const u16=(s,i)=>s.charCodeAt(i*2)|(s.charCodeAt(i*2+1)<<8);
     for(let i=0;i<g.index.count;i++)assert.equal(g.index.getX(i),u16(indices,i));
     for(let i=0;i<g.attributes.position.count;i++)for(let j=0;j<3;j++){
       const fixed=u16(raw,6*i+j)<<16>>16;
       assert.equal(g.attributes.position.array[i*3+j],fixed/4096+(j===1?6:0));
     }
   }
   assert.ok(Math.abs(root.userData.armWidth-2.32)<.001);
 }
 for(const child of root.children)closedSurface(child.material.name,makeRealPole.forDisplay(child.geometry));
 if(real!=='transformer'){
   const supported=makeRealPole({...s.nodes[2],real,variant,guy:'double'});
   for(const child of supported.children)closedSurface(child.material.name,makeRealPole.forDisplay(child.geometry));
 }
}
const kit=makePole(s.nodes[3]),ceramics=kit.children.filter(c=>c.geometry?.userData.fitting==='tp');
assert.equal(ceramics.length,3);
for(const [i,o] of ceramics.entries()){
 const pos=V(...armSockets[i]);pos.y+=9.01;
 assert.ok(o.position.distanceTo(pos)<.00001);
}
assert.equal(kit.children.filter(m=>m.geometry?.userData.fitting?.startsWith('pin')).length,3);
console.log('Full mesh topology, end caps, original sockets and opaque surfaces passed');
closedSurface('Glass chain link',makeRealPole.forDisplay(fitting(new T.Group(),'ring',fitting.steel).geometry));
const wireA={hv:[V(-1,10,0),V(0,10,0),V(1,10,0)],lv:V(.2,6,0)};
const wireB={hv:[V(-1,10,45),V(0,10,45),V(1,10,45)],lv:V(.2,6,45)};
for(const [v,pas] of [[20,false],[20,true],[45,false],[.23,false]]){
 const wires=wireMesh(wireA,wireB,v,pas);
 for(const child of wires.children){
   const test=child.geometry.clone(),p=test.attributes.position;
   // Tube seams contain sin(2π) residuals. Weld at micrometre precision.
   for(let i=0;i<p.array.length;i++)p.array[i]=Math.round(p.array[i]*1e6)/1e6;
   closedSurface('Capped wire '+v,test);test.dispose();
 }
 freeGroup(wires);
}
moving=lookup.get(3);
const straightMove=movePlan({x:0,z:1},false);
assert.ok(Math.abs(straightMove.n.yaw)<1e-6,'Moving along a straight span must preserve arm bearing');moving=null;
const supportsToCopy=[{type:'wire',dx:2,dz:5,lift:7,leg:0}];
const copied=turnedStays(supportsToCopy,PI/2)[0];
assert.ok(Math.abs(copied.dx-5)<1e-8&&Math.abs(copied.dz+2)<1e-8);
assert.equal(supportsToCopy[0].dx,2);
const slope=makePole({...s.nodes[3],mods:{offsets:[.03,.15,.07],spacing:.12}});
const seats=slope.userData.pinSeats;
assert.equal(mm(seats[1].y-seats[2].y),mm(1.08));
assert.equal(mm(seats[2].x-seats[0].x),mm(1.44));
console.log('Closed overhead conductors, fittings, moving poles and individual pin heights passed');
const optsBefore=quality;
quality='ultra';resize();assert.equal(sun.shadow.mapSize.x,4096);assert.deepEqual(imageSize(1920,1080),[3840,2160]);
assert.deepEqual(imageSize(320,180,true),[3840,2160]);assert.deepEqual(imageSize(160,200,true),[3072,3840]);
const oldCam={...view};
lighting('dusk',true);view.yaw=Math.atan2(-sunVec.x,-sunVec.z);view.pitch=-Math.asin(sunVec.y);setCam();
const passes=renderer.passes,allMeshes=[];scene.traverse(o=>{if(o.isMesh)allMeshes.push([o,o.material,o.visible])});
renderLandscape();
assert.equal(renderer.passes,passes+4);assert.equal(renderer.target,null);
for(const [obj,mat,v] of allMeshes){assert.equal(obj.material,mat);assert.equal(obj.visible,v)}
quality=optsBefore;resize();Object.assign(view,oldCam);setCam();lighting('day',true);
console.log('UHD frame sizing, shadow map, sun mask and render-state restore passed');
const oldModel=snapshot();
const pickControl=(key,value)=>$$('[data-'+key+']').find(x=>x.dataset[key]===value);
$('placeMenu').click();assert.ok(!$('placeList').hidden);
pickControl('mode','pole').click();assert.equal(mode,'pole');assert.ok($('placeList').hidden);
pickControl('mode','survey').click();assert.equal(mode,'survey');
pickControl('survey','area').click();assert.equal(surveyType,'area');
$('snapButton').click();assert.ok(!$('snapBox').hidden);
const wireBox=pickControl('snap','wire');wireBox.checked=false;wireBox.onchange();
assert.ok(!snap.wire&&pickControl('snap','mid').disabled);
$('snapReset').click();assert.ok(snap.wire&&!pickControl('snap','mid').disabled);
$('snapClose').click();assert.ok($('snapBox').hidden);
pickControl('survey','line').click();assert.equal(surveyType,'line');
console.log('Toolbar, placement, survey and snapping controls passed');
const origin={x:0,z:0},east={x:30,z:0},north={x:30,z:-40};
assert.equal(bearings(origin,east),90);
assert.equal(bearings(east,north),0);
assert.ok(dist(projected(east,0,40),north)<1e-8);
const reading=surveyStats([origin,east,north],true);
assert.equal(reading.area,600);assert.equal(reading.length,120);
const wireTest=spanMetrics(s.edges[0]);assert.ok(wireTest.sag>0&&wireTest.lowest.gap>0&&wireTest.length>135);
surveyPoints=[origin,east,north];surveyType='area';readSurvey();$('surveyDone').click();frame(21);
assert.ok(surveyFixed);$('surveyBack').click();assert.equal(surveyPoints.length,2);
$('setVector').click();$('vectorD').valueAsNumber=40;$('vectorA').valueAsNumber=0;$('vectorApply').click();assert.equal(surveyPoints.length,3);
surveyType='wire';fixedSpan=wireTest;readSurvey();frame(22);surveyType='line';changeMode('look');
snap.grid=5;assert.equal(groundSnap({x:4,z:6}).z,5);
const testPen=$('dimensions').getContext('2d');
drawSnapGuide(testPen,groundSnap({x:4,z:6}));
drawSnapGuide(testPen,lookup.get(3));
assert.equal(routePoints(origin,east,cfg.span+1e-10,0).length,0);
snap.grid=0;snap.angle=45;snap.length=5;
const snapped=groundSnap({x:11,z:1},origin);assert.ok(dist(snapped,{x:10,z:0})<1e-6);
snap.angle=0;snap.length=0;snap.square=true;
assert.ok(Math.abs(groundSnap({x:30.3,z:-20},east,origin).x-30)<1e-6);
snap.road=true;const lane={x:roadX(0,0)+5.7,z:0};assert.ok(Math.abs(nearRoad(groundSnap(lane).x,0)-6)<.00001);
precise=true;assert.equal(groundSnap(lane),lane);precise=false;snap={...snapDefaults};
assert.equal(s.nodes.length,5);assert.equal(s.cash,initialCash);
console.log('Survey, polygon, exact vector, span metrics, grid, angles, road and bypass passed');
inspect(lookup.get(3));frame(25);assert.equal($('sectionPanel').hidden,false);
$('closeSection').click();frame(27);assert.ok($('sectionPanel').hidden);
startTour();assert.ok(tour.length>160);stepTour(1.7);stepTour(.3);assert.ok(tour.distance>0);stopTour();
lighting('golden',true);assert.equal(sun.intensity,3.58);lighting('day',true);
openStudio(lookup.get(3));
changePart('wood','cu');changePart('arm','kit');changePart('ins','tp');
changePart('phase','0');changePart('ins','glass');frame(30);
assert.equal(studio.draft.mods.pins[0],'glass');assert.equal(studio.draft.mods.pins[2],'tp');
assert.equal(studio.draft.stays.length,2);
studio.tab='pins';renderStudio();focusStudio('pins');flight.duration=1;flight.time=0;frame(31);
phaseHandles();assert.equal($('handles').hidden,false);
const grip=$('grip0');grip.onpointerdown({preventDefault(){},pointerId:1,clientY:100});grip.onpointermove({clientY:59});grip.onpointerup();
assert.ok(studio.draft.mods.offsets[0]>0);assert.equal(studio.draft.mods.offsets[1],0);
const first=studio.visual.hv[0].clone();
const shot=to2(first);assert.ok(shot&&shot.x>640);
const root4=parts.get(4).root;assert.ok(root4.children.some(m=>m.userData.level===1));assert.ok(root4.children.some(m=>m.userData.level===-1));
assert.equal(studio.wires.length,2);compareStudio(true);assert.ok(parts.get(3).root.visible);compareStudio(false);
assert.equal(lookup.get(3).real,'corner');
$('photoTune').click();frame(34);assert.ok(studio.crop.w>350);expose();assert.ok(camera.view.enabled);closeStudio();frame(37);assert.equal(studio.photo,false);
closeStudio(true);assert.equal(camera.view.enabled,false);assert.equal(lookup.get(3).arm,'kit');
assert.ok(JSON.parse(localStorage.getItem(SAVE)).nodes[2].mods.pins);
assert.deepEqual(lookup.get(4).mods,{wood:'kelo',cap:false});undo();assert.equal(lookup.get(3).real,'corner');
openStudio(lookup.get(3));changePart('arm','strain');closeStudio();assert.equal(lookup.get(3).real,'corner');
assert.equal(s.cash,initialCash);
console.log('Studio, camera frustum, phase edits, preview, supports, save, undo and chart passed');
const existing=lookup.get(3),beforeEdits=snapshot();
openStudio(existing);chooseStudioTab('arm');changePart('arm','steel');changePart('dark','no');
assert.equal(studio.dirty,false);assert.equal(studio.draft.real,'corner');closeStudio();
openStudio(existing);chooseStudioTab('pins');changePart('phase','1');changePart('ins','tp');
assert.equal(studio.draft.real,'corner');
assert.equal(phaseName(studio.draft,1),insNames.tp);assert.equal(phaseName(studio.draft,0),'SDI38');
assert.equal(studio.visual.root.children.filter(c=>c.geometry.userData.fitting==='tp').length,1);
changePart('ins','sdi');assert.equal(studio.draft.real,'corner');
assert.ok(studio.visual.hv.every((pt,i)=>pt.distanceTo(parts.get(3).hv[i])<.00001));
changePart('ins','tp');changePart('arm','kit');
assert.deepEqual(studio.draft.mods.pins,['sdi','tp','sdi']);
assert.equal(makePole(studio.draft).children.filter(c=>c.geometry===sdi38).length,2);
closeStudio();
assert.equal(snapshot(),beforeEdits);
openStudio(existing);chooseStudioTab('stay');assert.ok(inSupports());
commitBrace({type:'prop',dx:4,dz:4,lift:7,leg:0});assert.equal(studio.draft.stays.length,3);
assert.equal(supportList(existing).length,2);
chooseStudioTab('light');changePart('lamp','on');lighting('night',true);frame(39);
assert.ok(streetLights.pool.some(l=>l.visible&&l.intensity>0));assert.ok(studio.visual.root.userData.lamp);
assert.ok(studio.visual.root.children.some(o=>o.geometry?.userData.fitting==='housing'));
lighting('day',true);streetLights.tick(0);assert.ok(!streetLights.pool.some(l=>l.visible));
chooseStudioTab('arm');changePart('arm','cornerArm');
const details=studio.visual.root.children.map(o=>o.geometry?.userData.fitting);
assert.equal(details.filter(k=>k==='roller').length,3);assert.equal(details.filter(k=>k==='disc').length,6);
assert.ok(details.includes('elbow'));
for(const [direction,side] of [['left',-1],['right',1]]){
 changePart('pull',direction);
 const points=studio.visual.root.userData.hv;
 const dx=points.map((v,i)=>v.x-[-1.2305,-.0905,1.2305][i]);
 assert.ok(dx.every(d=>side*d>.2&&Math.abs(d-dx[0])<1e-5),direction);
}
changePart('phase','2');changePart('chain','sdi');
assert.equal(phaseName(studio.draft,2),'SDI38');assert.notEqual(phaseName(studio.draft,1),'SDI38');
closeStudio();assert.equal(snapshot(),beforeEdits);
openStudio(existing);
changePart('coating','pas');assert.ok(studio.wires.every(g=>g.children[0].material===pasMat));closeStudio(true);
assert.ok(adj(3).every(e=>e.pas));assert.equal(lookup.get(3).real,existing.real);
openStudio(lookup.get(3));changePart('coating','bare');closeStudio(true);
assert.ok(adj(3).every(e=>!e.pas));assert.ok(adj(3).every(e=>spans.get(edgeKey(e)).children[0].material===cableMat));
assert.ok(cableMat.color.r>.4&&cableMat.metalness>.5&&pasMat.color.r<.01&&pasMat.roughness>.65);
undo();undo();assert.equal(snapshot(),beforeEdits);
console.log('Mirrored roller angles, single-phase changes, new materials and rollback passed');

openStudio(lookup.get(3));changePart('arm','pas');closeStudio(true);
assert.ok(adj(3).every(e=>e.pas));undo();
assert.equal(parts.get(3).root.userData.runs,0);
changeMode('line',null,{style:{...standard,v:.23,mods:{amka:2}}});
assert.ok(commitLine(lookup.get(3),lookup.get(4)));
assert.equal(parts.get(3).root.userData.runs,2);
assert.equal(spanMetrics(s.edges.at(-1)).pairs.length,2);
openStudio(lookup.get(4));chooseStudioTab('lv');changePart('amka','3');closeStudio(true);
assert.equal(s.edges.at(-1).runs,3);assert.equal(parts.get(3).root.userData.runs,3);
assert.equal(spans.get(edgeKey(s.edges.at(-1))).children.length,12);
erase({edge:s.edges.at(-1)});assert.equal(parts.get(3).root.userData.runs,0);
undo();undo();undo();assert.equal(s.cash,initialCash);
console.log('Studio support draft, night lighting, rollers, parallel cables and automatic hardware removal passed');
for(const i of [1,2,3,4,5]){
 openStudio(lookup.get(i));changePart('ins','tp');changePart('dark','yes');changePart('egg','brown');frame(40);
 assert.ok(Number.isFinite(quote()));assert.ok(studio.visual.hv.every(p=>Number.isFinite(p.y)));closeStudio();
}
const line20=makePole({...s.nodes[4],pole:'wood',arm:'strain',mods:{chain:true}});
const line45=makePole({...s.nodes[4],v:45,pole:'wood',arm:'strain',mods:{chain:true}});
const discs=g=>{let count=0;g.traverse(o=>{if(o.material===fitting.glass)count++});return count};
assert.equal(discs(line20),12);
assert.equal(discs(makePole({...s.nodes[4],pole:'wood',arm:'strain',mods:{chain:true,counts:[2,3,4],strings:[true,false,true]}})),12);assert.equal(discs(line45),18);console.log('Glass strings 2/3 units passed');
openBracing(lookup.get(3),true);
assert.equal(supportList(braceTarget).length,2);
assert.ok(supportList(braceTarget).every(a=>isOriginalStay(braceTarget,a)));
commitBrace({type:'prop',dx:-3.2,dz:4.7,lift:7.8,leg:0});
assert.equal(braceTarget.stays.length,3);
assert.equal(s.cash,initialCash-420);
grabAnchor(0);commitBrace({type:'wire',dx:1.75,dz:-5.3,lift:8.1,leg:0});
assert.equal(braceTarget.stays[0].dx,1.75);undo();assert.equal(braceTarget.stays[0].dx,6.6);
undo(true);assert.equal(braceTarget.stays[0].dx,1.75);
const old=JSON.parse(localStorage.getItem(SAVE));assert.equal(old.nodes[2].stays[0].type,'wire');
cancelEdit();assert.equal(mode,'look');
console.log('Custom supports, relocation, undo, redo & save passed');
for(const i of [1,2,3,4,5]){
 openBracing(lookup.get(i),true);
 const length=supportList(braceTarget).length;
 $('stayAngle').value='270';$('stayDist').value='4.75';$('placeExact').click();
 assert.equal(braceTarget.stays.length,length+1);
 assert.ok(Math.abs(braceTarget.stays[length].dx+4.75)<.00001);
 grabAnchor(length);$('stayAngle').value='45';$('stayDist').value='6';
 $('saveAnchor').click();assert.ok(Math.abs(braceTarget.stays[length].dz+6/Math.SQRT2)<.00001);
}
console.log('5 support layouts and exact bearing entry passed');
for(const [i,[name,,kind,style]] of presets.entries()){
 const spec={...standard,...style,kind:kind==='line'?'pole':kind,id:3,x:0,z:0};
 for(const variant of (style.real&&!style.tx?'ABCD':'A')){
  spec.variant=variant;if(spec.real)spec.guy=variantGuy(spec.real,variant);
  for(const custom of [false,true]){
   const n={...spec};if(custom&&n.tx!=='tower')n.stays=[{type:'wire',dx:4.3,dz:-2.77,lift:6.5,leg:-1},{type:'prop',dx:-6,dz:-4.6,lift:6.8,leg:1}];
   const p=makeVisual(n);const data=describeModel(n,p.root);
   assert.ok(!/NaN|undefined|Infinity/.test(data.table+data.brief+phaseDrawing(p.root.userData.hv)),name);
   if(!custom){
     for(const detail of ['head','full']){
       const fit=modelFrame(p.root,n,detail);
       for(const aspect of [.62,1.25,2.4]){
         const axis=V(.43,-.12,.91).normalize(),eye=new T.PerspectiveCamera(36,aspect,.05,110);
         const d=fitModel(fit,axis,aspect);
         eye.position.copy(fit.center).addScaledVector(axis,d);eye.lookAt(fit.center);eye.updateMatrixWorld(true);
         for(const pt of fit.corners){
           const uv=pt.clone().add(fit.center).project(eye);
           assert.ok(Math.max(Math.abs(uv.x),Math.abs(uv.y))<.841&&Math.abs(uv.z)<1,name+' '+detail);
         }
       }
     }
   }
   assert.equal(p.hv.length,3);assert.ok(Number.isFinite(costOf(n)),name);assert.ok(!structureArt(n).includes('NaN'));
   for(const g of p.root.children)assert.ok(Number.isFinite(g.geometry.boundingSphere.radius));
   freeGroup(p.root);
  }
  changeMode(kind,null,{style:spec});
 }
}
openSheet(lookup.get(3));assert.ok($('modal').open);modal.close();
paintPortrait();assert.ok(pictureCache.size);
console.log('Models, specification tables and portrait pipeline verified',presets.length);
changeMode('look');catalog();
for(const [text,arm] of [['vekapyörä','cornerArm'],['vetopyorakannatin','cornerArm'],['SDI-38','steel'],['SDI 38','steel'],['koukkulinja','hook'],['latvatappi','hook'],['riippueristinketju','suspension'],['PAS','pas'],['lasiketju 45','strain']]){
 $('catalogSearch').value=text;$('catalogSearch').oninput();
 assert.ok($$('[data-model]').some(b=>presets[+b.dataset.model][3].arm===arm),text);
}
$('catalogSearch').value='AMKA';$('catalogSearch').oninput();
assert.equal($$('[data-model]').length,2);assert.ok($('modelName').textContent.includes('AMKA'));
$('fav').click();pickControl('group','5').click();assert.equal($$('[data-model]').length,1);
$('spinCam').click();$('face').click();$('sideCam').click();$('overCam').click();pickControl('group','0').click();
$('catalogSearch').value='-no-such-product-';$('catalogSearch').oninput();assert.ok($('technical').hidden);
$('catalogSearch').value='';$('catalogSearch').oninput();pickControl('group','2').click();
assert.ok($$('[data-model]').every(b=>presets[+b.dataset.model][3].v===45));
$('choose').click();assert.equal(cfg.v,45);assert.equal(mode,'line');
console.log('Catalog search, voltage filters, empty results and selection passed');
const preLibrary=snapshot();
lastModel=0;
openStudio(lookup.get(3));chooseStudioTab('pins');changePart('phase','0');changePart('ins','tp');
$('keepDesign').click();$('designName').value='Koivu <A>'; $('designForm').onsubmit({preventDefault(){}});
assert.equal(readDesigns().length,1);assert.equal(readDesigns()[0].style.mods.pins[0],'tp');
assert.equal(readDesigns()[0].style.real,'corner');
assert.equal(readDesigns()[0].style.x,undefined);
closeStudio();assert.equal(snapshot(),preLibrary);
catalog();assert.equal($$('[data-model]').length,1);assert.ok($('rackList').innerHTML.includes('Koivu &lt;A&gt;'));
$('choose').click();assert.equal(mode,'line');assert.equal(cfg.mods.pins[0],'tp');
assert.equal(cfg.real,'corner');assert.equal(phaseName(cfg,1),'SDI38');
catalog();$('forgetModel').click();$('forgetCancel').click();assert.equal(readDesigns().length,1);
$('forgetModel').click();$('forgetYes').click();assert.equal(readDesigns().length,0);modal.close();
assert.equal(snapshot(),preLibrary);
console.log('Local design saved, reused, cancelled and removed without altering the map');
const wiresShader={...T.ShaderLib.standard,uniforms:{}};
cableMat.onBeforeCompile(wiresShader);
assert.ok(wiresShader.vertexShader.includes('strandMetres')&&wiresShader.fragmentShader.includes('pitchStrand'));
const firstTube=spans.get(edgeKey(s.edges[0])).children[0].geometry;
assert.ok(firstTube.attributes.strandMetres.getX(firstTube.attributes.position.count-1)>=44.9);
changeMode('line',null,{style:{...standard,real:'straight',arm:'steel'}});
const a=lookup.get(3);assert.ok(commitLine(a,{x:52,z:0}));assert.equal(s.edges.length,6);
assert.ok(commitLine(lineStart,{x:103,z:0}));assert.equal(s.edges.length,8);
for(const g of [...spans.values(),parts.get(lineStart.id).root]){
 for(const mesh of g.children){
  const shader={...T.ShaderLib.standard,uniforms:{}};
  mesh.material.onBeforeCompile(shader,renderer);
  if(shader.uniforms.uWorks){assert.ok(shader.uniforms.uWorksBase);assert.ok(shader.vertexShader.includes('vSweep'))}
 }
}
stepConstruction(performance.now()+5000);
const end=lineStart;
const ins=insertion({edge:s.edges[1],t:.55},{x:0,z:-20},'pole');
assert.ok(ins&&!ins.reason);assert.ok(commitLine(end,{x:ins.n.x,z:ins.n.z,insert:ins}));
assert.ok(energy.get(lineStart.id).has(20));console.log('Line splice & build',s.nodes.length);
changeMode('look');mini(true);
mapGo(3200,-7200);frame(53);frame(70);
assert.equal(view.x,3200);assert.equal(view.z,-7200);assert.ok(farms.some(f=>f.x>2500));
changeMode('pole');const n=placeOne(V(3300,0,-7200));assert.ok(n?.id);
openBracing(n,true);commitBrace({type:'prop',dx:2.6,dz:-5,lift:7.5,leg:0});assert.equal(n.stays.length,1);
mapGo(0,0);frame(180);mapGo(3300,-7200);frame(220);assert.equal(lookup.get(n.id).stays[0].dz,-5);
console.log('Travel, land and remote build passed',view.x,view.z);
settings();assert.ok($('seedInput'));console.log('Seed',WORLD_SEED);
