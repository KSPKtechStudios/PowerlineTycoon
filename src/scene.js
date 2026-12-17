const T=THREE, $=id=>document.getElementById(id), $$=sel=>Array.from(document.querySelectorAll(sel));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),mix=(a,b,t)=>a+(b-a)*t, PI=Math.PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), UP=V(0,1,0);
const canvas=$('view'), renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.085,3500);
const env=new T.HemisphereLight(),sun=new T.DirectionalLight(),sunVec=V();
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.018;
sun.shadow.bias=-.00007;
scene.add(env,sun,sun.target);
scene.fog=new T.FogExp2(0xc5d5dc,.00218);
scene.background=scene.fog.color;
let quality='normal',shaftStrength=65;
try{const v=localStorage.getItem('linjamaa.rays');if(v!==null&&Number.isFinite(+v))shaftStrength=clamp(+v,0,100)}catch{}
try{quality=localStorage.getItem('linjamaa.quality')||quality}catch{}
let shadowAnchor=V(0,-9999,0),shadowRange=0;
const shadowRight=V(),shadowUp=V();
function aimSun(){
 const target=sun.target.position.copy(shadowAnchor);
 // Keep static details on the same texels when the camera moves.
 shadowRight.crossVectors(UP,sunVec).normalize();
 shadowUp.crossVectors(sunVec,shadowRight);
 const pitch=2*shadowRange/sun.shadow.mapSize.x;
 for(const axis of [shadowRight,shadowUp]){
   const offset=target.dot(axis);
   target.addScaledVector(axis,Math.round(offset/pitch)*pitch-offset);
 }
 sun.position.copy(target).addScaledVector(sunVec,shadowRange*2+110);
 sun.target.updateMatrixWorld();sun.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
}
function refreshShadows(point,dist,force=false){
 const r=dist<12?19:dist<24?36:dist<60?78:dist<145?160:325;
 if(!force&&shadowAnchor.distanceToSquared(point)<r*r*.032&&r===shadowRange)return;
 shadowAnchor.copy(point);shadowRange=r;
 const c=sun.shadow.camera;
 Object.assign(c,{left:-r,right:r,top:r,bottom:-r,near:1,far:r*4+230});
 c.updateProjectionMatrix();sun.shadow.normalBias=r*.00046;
 aimSun();
}
const textureLimit=renderer.capabilities?.maxTextureSize||4096;
function imageSize(w,h,photo=false){
 const scale=Math.min(1,textureLimit/3840);
 const max=3840*scale;
 const k=photo?max/Math.max(w,h):quality==='ultra'?Math.min(max/Math.max(w,h),Math.sqrt(3840*2160/(w*h))):
   quality==='fast'?Math.min(1,devicePixelRatio)*.85:Math.min(devicePixelRatio,quality==='high'?2:1.35);
 return [Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))];
}
function setShadows(photo=false){
 const map=usage=>Math.min(textureLimit,usage);
 const size=map(photo||quality==='ultra'?4096:quality==='high'?3072:2048);
 if(sun.shadow.mapSize.x!==size){
   sun.shadow.map?.dispose();sun.shadow.map=null;
   sun.shadow.mapSize.set(size,size);shadowRange=0;
 }
 renderer.shadowMap.enabled=photo||quality!=='fast';renderer.shadowMap.needsUpdate=true;
}
function resize(){
 const w=innerWidth||1,h=innerHeight||1;
 camera.aspect=w/h;camera.updateProjectionMatrix();
 renderer.setPixelRatio(1);renderer.setSize(...imageSize(w,h),false);setShadows();
}
resize();window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('boot').hidden=false;$('load').textContent='Näytönohjain palautuu…'});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
// Colour entries are sRGB. Three interpolates the light and sky colours in linear space.
const daylightPresets={
 day:{sky:0xd9eaff,ground:0xb6ab8e,ambient:1.55,light:0xfff0d7,power:2.73,dir:[.62,.76,.35],
      horizon:0xc9dce6,zenith:0x397ec0,cloudTop:0xfffef9,cloudBase:0xabc0cf,glow:0xffedd2,cover:0,shade:.19},
 golden:{sky:0xd6dff7,ground:0xc7a384,ambient:1.48,light:0xffc484,power:3.58,dir:[.53,.32,.82],
      horizon:0xf6d8b8,zenith:0x527bae,cloudTop:0xffdfa8,cloudBase:0xae97a0,glow:0xffad5d,cover:.09,shade:.25},
 dusk:{sky:0xffe6da,ground:0xb5a6a0,ambient:1.18,light:0xffb36e,power:3.85,dir:[-.23,.174,-.958],
      horizon:0xffd5a5,zenith:0x355d87,cloudTop:0xffdbac,cloudBase:0x916d70,glow:0xffb65d,cover:.025,shade:.23},
 night:{sky:0x9ab3e4,ground:0x6d799a,ambient:.34,light:0x9bb7ff,power:.34,dir:[-.38,.69,.66],
      horizon:0x263855,zenith:0x040d22,cloudTop:0x2a3952,cloudBase:0x0d1526,glow:0xbad6ff,cover:.24,shade:.13},
 cloud:{sky:0xe6f1ff,ground:0x99978c,ambient:2.44,light:0xfff9ec,power:.57,dir:[.61,.71,.44],
      horizon:0xbecdd5,zenith:0x748ea9,cloudTop:0xe3e8ec,cloudBase:0x8394a7,glow:0xe9f3ff,cover:1,shade:.07}
};
const daylight={
 sky:{value:env.color},ground:{value:env.groundColor},light:{value:sun.color},horizon:{value:scene.fog.color},
 zenith:{value:new T.Color()},cloudTop:{value:new T.Color()},cloudBase:{value:new T.Color()},glow:{value:new T.Color()},
 dir:{value:sunVec},ambient:{value:0},power:{value:0},cover:{value:0},shade:{value:0}
};
const breezeTime={value:0};
let daylightTransition=null;
function setDaylight(key,instant=false){
 const preset=Object.hasOwn(daylightPresets,key)?daylightPresets[key]:daylightPresets.day;
 const tracks=Object.entries(daylight).map(([name,uniform])=>{
   const a=uniform.value,b=preset[name];
   if(typeof a==='number')return t=>{uniform.value=mix(a,b,t)};
   const start=a.clone(),end=a.isColor?new T.Color(b):V(...b).normalize();
   return t=>a.copy(start).lerp(end,t);
 });
 daylightTransition={tracks,t:instant?1:0};
 if(instant)stepDaylight(0);
}
function stepDaylight(dt){
 if(dt&&!reducedMotion())breezeTime.value+=dt;
 if(!daylightTransition)return;
 const anim=daylightTransition;
 anim.t=Math.min(1,anim.t+dt/1.65);
 for(const apply of anim.tracks)apply(anim.t*anim.t*(3-2*anim.t));
 sunVec.normalize();sun.intensity=daylight.power.value;env.intensity=daylight.ambient.value;
 if(shadowRange)aimSun();
 if(anim.t===1)daylightTransition=null;
}
setDaylight('day',true);
function skyDome(){
 // A tileable noise texture sampled along rays through two cloud layers.
 const s=256,a=new Uint8Array(s*s),seed=(()=>{let n=1911;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)>>>24)})();
 for(let i=0;i<a.length;i++)a[i]=seed();
 const tex=new T.DataTexture(a,s,s,T.RedFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{lightDir:daylight.dir,ns:{value:tex},wind:{value:0},horizon:daylight.horizon,zenith:daylight.zenith,
   cloudTop:daylight.cloudTop,cloudBase:daylight.cloudBase,glow:daylight.glow,cover:daylight.cover},
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.0)).xyww;}`,
 fragmentShader:`varying vec3 dir;
 uniform sampler2D ns;
 uniform vec3 lightDir,horizon,zenith,cloudTop,cloudBase,glow;
 uniform float wind,cover;
 float cloud(vec2 p){
   float f=0.,m=.51;
   for(int i=0;i<6;i++){f+=m*texture2D(ns,p).r;p=mat2(1.72,1.25,-1.25,1.72)*p+.432;m*=.51;}
   return f;
 }
 void main(){
   vec3 d=normalize(dir);float h=max(d.y,0.);
   float sun=max(dot(d,lightDir),0.);
   float haze=smoothstep(.0,.13,h);
   vec3 col=mix(horizon,zenith,1.-exp(-3.76*h));
   float lowSun=1.-smoothstep(.15,.55,lightDir.y);
   col+=glow*pow(sun,7.)*(.25-.15*cover)*haze;
   col=mix(col,horizon,.19*lowSun*pow(1.-h,3.));
   float alpha=0.;
   if(h>.001){
     vec2 p=d.xz/(h+.068)*.012+vec2(.082+wind,.29);
     float n=cloud(p);
     float high=texture2D(ns,p*vec2(1.4,6.7)).r*.61+texture2D(ns,p*vec2(4.,15.)).r*.39;
     col=mix(col,cloudTop,.19*haze*smoothstep(.39,.84,high));
     alpha=smoothstep(.498-.254*cover,.684-.254*cover,n)*haze;
     float heightLight=1.-smoothstep(.38,.78,n);
     float edge=1.-smoothstep(.07,.88,alpha);
     vec3 cl=mix(cloudBase,cloudTop,.09+.73*heightLight+.15*sun);
     cl+=glow*(.21+.53*pow(sun,8.))*edge*(1.-cover);
     col=mix(col,cl,alpha);
   }
   float disk=smoothstep(.99994,.999976,sun);
   col+=glow*(1.-cover)*haze*(.38+.28*lowSun)*pow(sun,420.)*(1.-.84*alpha);
   col+=glow*haze*(1.-.85*cover)*(1.-alpha*.94)*(.47*pow(sun,93.)+2.6*disk);
   float night=1.-smoothstep(.04,.18,horizon.g);
   vec2 cell=d.xz/(.25+h)*390.;
   float seed=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);
   col+=night*haze*(1.-alpha)*smoothstep(.994,1.,seed)*(1.-smoothstep(.02,.23,length(fract(cell)-.5)))*.65;
   col+=night*glow*smoothstep(.99984,.99987,sun)*(1.-alpha);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`});
 const sky=new T.Mesh(new T.SphereGeometry(1600,36,22),m);
 // Draw last among opaque objects so terrain pixels skip the sky shader.
 sky.renderOrder=100;sky.frustumCulled=false;scene.add(sky);return sky;
}
const gardens=[[-52,-52],[-46,44],[83,-105],[74,115],[-59,-135],[95,202],[-38,192]];
const sky=skyDome(),terrain=makeLand(scene);
const simMats=new Map();
// A broad sky reflection keeps glazed insulators and metalwork readable in shadow.
// The hemisphere changes with the daylight and needs no cube-map renders.
function skyReflection(s){
 s.uniforms.sunAxis=daylight.dir;s.uniforms.sunTint=daylight.light;
 s.uniforms.skyEdge=daylight.horizon;s.uniforms.skyTop=daylight.zenith;
 s.fragmentShader='uniform vec3 skyEdge,skyTop,sunAxis,sunTint;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   vec3 refl=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
   float fresnel=pow(1.-saturate(dot(normal,geometryViewDir)),5.);
   float gloss=1.-material.roughness;
   vec3 tint=mix(skyEdge,skyTop,smoothstep(.04,.94,refl.y));
   vec3 skyLight=mix(vec3(.085,.108,.059),tint,smoothstep(-.26,.11,refl.y));
   float glint=pow(max(0.,dot(normalize(refl),sunAxis)),260.);
   skyLight+=sunTint*.72*glint*gloss;
   reflectedLight.indirectSpecular+=skyLight*mix(material.specularColor,vec3(.76),fresnel*gloss)*gloss;
 `);
}
function simplifyMaterial(mat){
 if(mat.map||mat.transparent||mat.userData.fixed||!mat.isMeshStandardMaterial)return mat;
 const type=(mat.metalness>.15?'metal':mat.roughness<.42?'shiny':'matte')+mat.side;
 if(!simMats.has(type))simMats.set(type,new T.MeshStandardMaterial({vertexColors:true,metalness:mat.metalness>.15?.31:0,roughness:mat.roughness<.42?.28:mat.metalness>.15?.53:.84,side:mat.side}));
 return simMats.get(type);
}
// Transform the detailed parts into contiguous vertex buffers. Materials and textures remain shared.
function batch(model){
 model.updateMatrixWorld(true);
 const sets=new Map(),far=new Map(),res=new T.Group();
 res.name=model.name;
 res.userData=model.userData;
 model.traverse(o=>{
   if(!o.isMesh||!o.visible)return;
   const mat=simplifyMaterial(o.material);
   if(mat.isMeshStandardMaterial&&mat.onBeforeCompile===T.Material.prototype.onBeforeCompile)mat.onBeforeCompile=skyReflection;
   if(o.geometry.userData.fitting){
     // The detailed imported buffers are shared by all posts, including the preview.
     const fine=new T.Mesh(makeRealPole.forDisplay(o.geometry),o.material);
     if(o.material.onBeforeCompile===T.Material.prototype.onBeforeCompile)o.material.onBeforeCompile=skyReflection;
     fine.matrixAutoUpdate=false;fine.matrix.copy(o.matrixWorld);
     fine.userData.level=1;fine.receiveShadow=fine.castShadow=true;
     res.add(fine);
     if(!fitting.proxy(o.geometry.userData.fitting).length)return;
     if(!far.has(mat))far.set(mat,[]);
     for(const geometry of fitting.proxy(o.geometry.userData.fitting))
       far.get(mat).push({geometry,matrixWorld:o.matrixWorld,material:o.material});
     return;
   }
   if(!sets.has(mat))sets.set(mat,[]);
   const geometry=makeRealPole.forDisplay(o.geometry);
   sets.get(mat).push(geometry===o.geometry?o:{geometry,matrixWorld:o.matrixWorld,material:o.material});
 });
 for(const group of [sets,far])for(const [mat,parts] of group){
   let vc=0,ic=0;
   for(const p of parts){const g=p.geometry;vc+=g.attributes.position.count;ic+=g.index?g.index.count:g.attributes.position.count}
   const geo=new T.BufferGeometry(),pos=new Float32Array(vc*3),nor=new Float32Array(vc*3),uv=new Float32Array(vc*2);
   const colors=mat.vertexColors?new Float32Array(vc*3):null;
   const ind=vc>65534?new Uint32Array(ic):new Uint16Array(ic);
   let v=0,k=0;const vec=V(),nm=new T.Matrix3();
   for(const p of parts){
     const g=p.geometry;if(!g.attributes.normal)g.computeVertexNormals();
     const attrs=g.attributes,len=attrs.position.count,colour=p.material.color;
     nm.getNormalMatrix(p.matrixWorld);
     for(let i=0;i<len;i++){
       vec.fromBufferAttribute(attrs.position,i).applyMatrix4(p.matrixWorld).toArray(pos,3*(v+i));
       vec.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(nm).toArray(nor,3*(v+i));
       if(attrs.uv){uv[2*(v+i)]=attrs.uv.getX(i);uv[2*(v+i)+1]=attrs.uv.getY(i)}
       if(colors)colour.toArray(colors,3*(v+i));
     }
     if(g.index){for(let i=0;i<g.index.count;i++)ind[k++]=v+g.index.getX(i)}
     else for(let i=0;i<len;i++)ind[k++]=v+i;
     v+=len;
   }
   geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));
   if(colors)geo.setAttribute('color',new T.BufferAttribute(colors,3));
   geo.setIndex(new T.BufferAttribute(ind,1));
   geo.computeBoundingSphere();geo.computeBoundingBox();
   const part=new T.Mesh(geo,mat);
   if(group===far){part.userData.level=-1;part.visible=false}
   part.receiveShadow=true;part.castShadow=true;res.add(part);
 }
 return res;
}
function freeGroup(g){if(!g)return;g.removeFromParent();g.traverse(m=>{if((m.isMesh||m.isLine)&&!m.geometry.userData.fitting)m.geometry.dispose()})}
const houseTypes=Array.from({length:7},(_,i)=>batch(makeFarm(i)));
function cottage({id,x,z,side},index=Math.abs(id)%7){
 const source=houseTypes[index],model=source.clone();
 model.rotation.y=(side<0?1:-1)*PI*.5+Math.sin(index*17)*.11;
 model.position.set(x,height(x,z)-.06,z);scene.add(model);model.updateMatrixWorld(true);
 const service=model.localToWorld(source.userData.service.clone());
 return {id,x,z,kind:'farm',service,model};
}
const farms=gardens.map(([x,z],i)=>cottage({x,z,id:-1-i,side:Math.sign(x)},i));
let housePatch='';
function refreshHouses(x,z,force=false){
 const cx=Math.round(x/160),cz=Math.round(z/160),key=cx+','+cz;
 if(!force&&key===housePatch)return;
 housePatch=key;
 const wanted=new Map(landFarms(cx*160,cz*160,1300).map(f=>[f.id,f]));
 const linked=new Set();
 for(const e of s.edges){
   const id=Math.min(e.a,e.b);
   if(id>-1000)continue;
   linked.add(id);
   if(wanted.has(id)||farms.some(f=>f.id===id))continue;
   const near=s.nodes.find(n=>n.id===Math.max(e.a,e.b));
   if(!near)continue;
   const f=landFarms(near.x,near.z,140).find(f=>f.id===id);
   if(f)wanted.set(id,f);
 }
 for(let i=farms.length-1;i>=gardens.length;i--){
   const f=farms[i];
   if(wanted.has(f.id)||linked.has(f.id))continue;
   f.model.removeFromParent();farms.splice(i,1);lookup.delete(f.id);energy.delete(f.id);
 }
 const exist=new Set(farms.map(f=>f.id));
 for(const f of wanted.values()){
   if(exist.has(f.id))continue;
   const n=cottage(f);
   farms.push(n);lookup.set(n.id,n);energy.set(n.id,new Set());
 }
 for(const f of farms)f.model.visible=Math.hypot(f.x-x,f.z-z)<1220;
 renderer.shadowMap.needsUpdate=true;
}

