// The showcase reads the same source buffers as the world. No simplified
// models, scene weather, changes to shared materials or changes to a draft.
const partCatalog=[
 ['sdi','SDI38','Tappieristin · vetoholkki','SM_Pylvas_20kV.fbx'],
 ['tp','Turun Posliini','Tappieristin','posliinieristin_20kV.glb'],
 ['disc','Vetoeristinketju','Lasi · 2 lautasta','lasieristinketju.glb'],
 ['stay','Haruseristin','Tuenta','haruseristin.glb'],
 ['arm','Kolmio-orsi','Teräsorsi ja tapit','kolmio_orsi_pylvas.glb'],
 ['elbow','Kulmaorsi','Teräsorsi','kulmaorsi.glb'],
 ['roller','Vetopyöräkannatin','Kulmaorsi · vekapyörä','kulmarulla.glb'],
 ['lamp','SON 100 W','Suurpainenatriumvalaisin','katuvalaisin_tasolasi_100W_SON.glb']
];
function selectedPart(n,tab='',phase=-1){
 const m=n?.mods||{},i=Math.max(0,phase);
 if(tab==='stay')return 'stay';
 if(tab==='light'||!tab&&m.lamp)return m.lamp?'lamp':null;
 if(tab!=='pins'&&n.tx!=='tower'&&n.v!==.23){
   if(n.arm==='kit')return 'arm';
   if(n.arm==='cornerArm')return 'elbow';
 }
 if(n.tx!=='tower'&&n.v!==.23&&['strain','cornerArm','suspension'].includes(n.arm)){
   if(m.sdiChains?.[i])return 'sdi';
   return (m.strings?.[i]??m.chain)?'disc':null;
 }
 if(tab==='arm'||n.v===.23)return null;
 const pin=m.pins?.[i]||n.ins;
 if(pin==='tp')return 'tp';
 return pin==='sdi'||n.real&&n.real!=='transformer'&&pin==='white'?'sdi':null;
}
// Strip lights reflected in the glaze and metal. The diffuse light has its
// own rig; both rotate with the light control, independent of world time.
function stripLighting(shader,angle){
 shader.uniforms.stripAngle=angle;
 shader.fragmentShader='uniform float stripAngle;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   vec3 rStudio=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
   float cr=cos(stripAngle),sr=sin(stripAngle);
   rStudio.xz=mat2(cr,-sr,sr,cr)*rStudio.xz;
   float spread=material.roughness*material.roughness;
   float keyPanel=1.-smoothstep(.10,.145+spread,abs(rStudio.x+.45));
   keyPanel*=smoothstep(-.73,-.51,rStudio.y)*smoothstep(.1,.42,rStudio.z);
   float edgePanel=1.-smoothstep(.03,.07+spread,abs(rStudio.z+.34));
   edgePanel*=smoothstep(-.6,.18,rStudio.x);
   float roof=smoothstep(.72,.93,rStudio.y);
   vec3 panels=vec3(3.2,3.04,2.85)*keyPanel+vec3(1.9,2.48,3.2)*edgePanel+vec3(.85,.96,1.08)*roof;
   float fr=pow(1.-saturate(dot(normal,geometryViewDir)),5.);
   reflectedLight.indirectSpecular+=panels*mix(material.specularColor,vec3(.6),fr)*(1.-spread);
 `);
}
function partModel(key,angle){
 const root=new T.Group(),materialCache=new Map();
 const steel=fitting.steel,dark=fitting.dark;
 const insert=(name,mat=steel,...p)=>fitting(root,name,mat,...p);
 if(key==='sdi')makeRealPole.mountSDI(root,V());
 if(key==='tp'||key==='stay')insert(key,fitting.tp);
 if(key==='arm'){
   insert('arm');
   for(let i=0;i<3;i++){const [x,y,z]=armSockets[i];insert('pin'+i,steel,x,y-.215,z)}
 }
 if(key==='elbow')insert('elbow');
 if(key==='roller'){insert('roller');insert('bumper',dark)}
 if(key==='disc'){
   insert('ring');
   for(const y of [0,-.105]){insert('disc',fitting.glass,0,y,0);insert('metal',steel,0,y,0)}
   insert('bottom');
 }
 if(key==='lamp')for(const [name,mat] of Object.entries(streetLights.materials))insert(name,mat);
 let faces=0;
 for(const mesh of root.children){
   const src=mesh.material;
   faces+=mesh.geometry.index.count/3;
   mesh.geometry=makeRealPole.forDisplay(mesh.geometry);
   if(!materialCache.has(src)){
     const mat=src.clone();
     mat.side=T.DoubleSide;mat.shadowSide=T.BackSide;
     if(!mat.transparent)mat.depthWrite=true;
     mat.onBeforeCompile=shader=>stripLighting(shader,angle);
     if(src===fitting.glass)mat.roughness=.107;
     if(src===fitting.tp||src.name==='white')mat.roughness=.16;
     if(src===streetLights.materials.arc)mat.emissive.set(0x261205);
     if(src===streetLights.materials.lens){mat.emissive.set(0);mat.opacity=.3}
     if(mesh.geometry.userData.fitting==='bumper'){mat.color.set(0x1b1d1f);mat.roughness=.82;mat.metalness=0}
     materialCache.set(src,mat);
   }
   mesh.material=materialCache.get(src);mesh.castShadow=!mesh.material.transparent;
   // At macro scale the stacked FBX skirts alias against their own shadow.
   // Keep the ceramic under the studio lights and cast onto the steel clip.
   mesh.receiveShadow=mesh.geometry.name!=='Eristin_Valk';
 }
 const box=new T.Box3().setFromObject(root,true),size=box.getSize(V()),center=box.getCenter(V());
 root.position.copy(center).negate();root.updateMatrixWorld(true);
 return {root,size,faces,dispose(){root.removeFromParent();for(const m of materialCache.values())m.dispose()}};
}
const partDialog=$('partViewer');
let partsRoom=null;
function prepareParts(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.005,50);
 const key=new T.DirectionalLight(0xfff0da,2.95),rim=new T.DirectionalLight(0xbddcff,3.6),fill=new T.HemisphereLight(0xe4f2ff,0xaab5c8,1.45);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00048;
 stage.add(key,rim,fill);
 const angle={value:0},host=$('partCanvas'),canvas=renderer.domElement;
 host.appendChild(canvas);
 let model=null,index=0,yaw=0,pitch=0,zoom=1,turn=0,tilt=0,scale=1,spin=false,pale=false,drag=null;
 let panX=0,panY=0,destX=0,destY=0;
 let queued=false,last=0,half=1,shadowDirty=true,bufferW=0,bufferH=0;
 const queue=()=>{if(!queued&&partDialog.open){queued=true;requestAnimationFrame(step)}};
 function step(now){
   queued=false;if(!partDialog.open||!model||document.hidden)return;
   const dt=Math.min(.05,(now-last)/1000);last=now;
   if(spin&&!drag)turn+=dt*.42;
   const k=reducedMotion()||drag?1:1-Math.exp(-dt*17);
   panX=mix(panX,destX,k);panY=mix(panY,destY,k);
   yaw=mix(yaw,turn,k);pitch=mix(pitch,tilt,k);zoom=mix(zoom,scale,k);
   const w=host.clientWidth,h=host.clientHeight;
   if(w&&h)paint(w,h,Math.min(2,devicePixelRatio));
   if(spin||Math.abs(turn-yaw)+Math.abs(tilt-pitch)+Math.abs(scale-zoom)+Math.abs(destX-panX)+Math.abs(destY-panY)>.00001)queue();
 }
 function paint(w,h,ratio){
   const width=Math.round(w*ratio),height=Math.round(h*ratio);
   if(width!==bufferW||height!==bufferH){
     renderer.setSize(width,height,false);bufferW=width;bufferH=height;
   }
   const aspect=w/h,range=half/zoom;
   eye.left=panX-range*aspect;eye.right=panX+range*aspect;eye.top=panY+range;eye.bottom=panY-range;
   eye.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5*half);
   eye.near=.001;eye.far=Math.max(10,half*14);
   eye.lookAt(0,0,0);eye.updateProjectionMatrix();
   const a=angle.value;
   key.position.set(Math.sin(a),.83,Math.cos(a)).multiplyScalar(half*4);
   rim.position.set(-Math.sin(a),.36,-Math.cos(a)).multiplyScalar(half*3);
   if(shadowDirty){
     const d=half*1.72;
     Object.assign(key.shadow.camera,{left:-d,right:d,bottom:-d,top:d,near:.001,far:d*6});
     key.shadow.normalBias=d*.0031;key.shadow.camera.updateProjectionMatrix();
     renderer.shadowMap.needsUpdate=true;shadowDirty=false;
   }
   renderer.render(stage,eye);
 }
 function spinTo(on){
   spin=on;$('partSpin').setAttribute('aria-pressed',String(on));
   $('partSpin').textContent=on?'Pysäytä':'Kierto';queue();
 }
 function fit(){
   const aspect=Math.max(.35,host.clientWidth/Math.max(1,host.clientHeight));
   const {x,y,z}=model.size,extent=Math.max(Math.hypot(x,z)/aspect,y);
   half=Math.max(extent*.65,model.size.length()*.53);
   shadowDirty=true;queue();
 }
 function pose(a,b){
   spinTo(false);
   destX=destY=0;
   turn=yaw+Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw));tilt=b;scale=1;queue();
 }
 function reset(){
   const id=partCatalog[index][0];
   pose(id==='lamp'?-.46:id==='arm'||id==='elbow'?.37:.56,id==='lamp'?-.48:.18);
 }
 function select(i){
   index=(i+partCatalog.length)%partCatalog.length;
   const [id,name,type,file]=partCatalog[index];
   model?.dispose();model=partModel(id,angle);stage.add(model.root);
   $('partCount').textContent=String(index+1).padStart(2,'0')+' / '+String(partCatalog.length).padStart(2,'0');
   $('partType').textContent=type;$('partName').textContent=name;
   $('partSource').textContent=file+'   ·   '+model.faces.toLocaleString('fi-FI')+' kolmiota';
   $('partMeasure').innerHTML=['Leveys','Korkeus','Syvyys'].map((s,k)=>'<span>'+s+'<b>'+mm(model.size.getComponent(k))+'</b></span>').join('');
   for(const [j] of partCatalog.entries())$('partPick'+j).setAttribute('aria-pressed',String(index===j));
   $('partPick'+index).scrollIntoView?.({block:'nearest',inline:'nearest'});
   fit();reset();zoom=1;pitch=tilt;yaw=turn;panX=panY=0;
   if(!reducedMotion())host.animate?.([{opacity:.3,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],{duration:270,easing:'ease-out'});
 }
 function relight(){
   const a=+$('partLighting').value;
   $('partDegrees').textContent=a+'°';angle.value=a*PI/180;shadowDirty=true;queue();
 }
 $('partMark').innerHTML=icon('catalog');$('leavePart').innerHTML=icon('close');
 $('partPicks').innerHTML=partCatalog.map(([,name],i)=>'<button id="partPick'+i+'"><small>'+String(i+1).padStart(2,'0')+'</small>'+name+'</button>').join('');
 for(const [i] of partCatalog.entries())$('partPick'+i).onclick=()=>select(i);
 $('partLighting').oninput=relight;
 $('partFace').onclick=()=>pose(0,0);$('partSide').onclick=()=>pose(PI/2,0);$('partTop').onclick=()=>pose(0,PI/2-.0001);
 $('partReset').onclick=reset;$('partSpin').onclick=()=>spinTo(!spin);
 $('partTone').onclick=()=>{
   pale=!pale;partDialog.classList.toggle('pale',pale);
   $('partTone').textContent=pale?'Tumma tausta':'Vaalea tausta';
   renderer.toneMappingExposure=pale?.91:1.04;queue();
 };
 $('partSave').onclick=()=>{
   const [w,h]=imageSize(host.clientWidth,host.clientHeight,true);
   const out=document.createElement('canvas');out.width=w;out.height=h;
   const ctx=out.getContext('2d'),bg=ctx.createRadialGradient(w*.49,h*.46,0,w*.5,h*.5,Math.hypot(w,h)*.54);
   bg.addColorStop(0,pale?'#eff4f6':'#394957');bg.addColorStop(1,pale?'#a1acb6':'#10151c');
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   try{paint(w,h,1);ctx.drawImage(canvas,0,0,w,h)}finally{queue()}
   const name=partCatalog[index][0];
   out.toBlob(blob=>{
     if(!blob){$('partSave').textContent='Tallennus epäonnistui';return}
     const url=URL.createObjectURL(blob),link=document.createElement('a');
     link.href=url;link.download='Linjamaa-'+name+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
   },'image/png');
 };
 canvas.onpointerdown=e=>{
   e.preventDefault();spinTo(false);turn=yaw;tilt=pitch;
   canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,move:e.button!==0||e.shiftKey,id:e.pointerId};
   destX=panX;destY=panY;scale=zoom;
 };
 canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
   if(drag.move){
     const k=2*half/(zoom*host.clientHeight);
     destX=clamp(destX-dx*k,-half,half);destY=clamp(destY+dy*k,-half,half);
   }else{turn-=dx*.009;tilt=clamp(tilt+dy*.009,-1.568,1.568)}
   queue();
 };
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null;
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onwheel=e=>{
   e.preventDefault();spinTo(false);
   const target=clamp(scale*Math.exp(-e.deltaY*(e.deltaMode===1?.043:.00145)),.55,6);
   const box=canvas.getBoundingClientRect(),shift=2*half*(1/scale-1/target)/box.height;
   destX=clamp(destX+(e.clientX-box.left-box.width*.5)*shift,-half,half);
   destY=clamp(destY+(box.top+box.height*.5-e.clientY)*shift,-half,half);
   if(target<=1)destX=destY=0;
   scale=target;queue();
 };
 canvas.ondblclick=reset;
 partDialog.onkeydown=e=>{
   if(e.target===$('partLighting'))return;
   if(e.key==='Home'){e.preventDefault();reset()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(index+(e.key==='ArrowRight'?1:-1))}
 };
 const obs=new ResizeObserver(()=>{if(model&&partDialog.open)fit()});obs.observe(host);
 $('leavePart').onclick=()=>partDialog.close();
 partDialog.onclose=()=>{if(partDialog.open)return;spin=false;drag=null;model?.dispose();model=null;last=0};
 document.addEventListener?.('visibilitychange',queue);
 return {show(id){
   partDialog.showModal();$('partLighting').value=-42;relight();
   select(Math.max(0,partCatalog.findIndex(p=>p[0]===id)));queue();
 }};
}
function openParts(id='sdi'){
 if(partDialog.open)return;
 keys.clear();cancelGesture();clearPreview();
 partsRoom??=prepareParts();partsRoom.show(id);
}
