const T=THREE, $=id=>document.getElementById(id), $$=sel=>Array.from(document.querySelectorAll(sel));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),mix=(a,b,t)=>a+(b-a)*t, PI=Math.PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), UP=V(0,1,0);
const canvas=$('view'), renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.085,3500);
const env=new T.HemisphereLight(0xe3f1ff,0xa29980,1.65),sun=new T.DirectionalLight(0xffefd7,2.45),sunVec=V(60,75,35).normalize();
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.018;
sun.shadow.bias=-.00013;
scene.add(env,sun,sun.target);
scene.fog=new T.FogExp2(0xc5d5dc,.00218);
scene.background=scene.fog.color;
let quality='normal';
try{quality=localStorage.getItem('linjamaa.quality')||quality}catch{}
let shadowAnchor=V(0,-9999,0),shadowRange=0;
function refreshShadows(point,dist,force=false){
 const r=dist<24?39:dist<60?82:dist<145?160:325;
 if(!force&&shadowAnchor.distanceToSquared(point)<r*r*.032&&r===shadowRange)return;
 shadowAnchor.copy(point);shadowRange=r;
 const c=sun.shadow.camera;
 Object.assign(c,{left:-r,right:r,top:r,bottom:-r,near:1,far:r*4+230});
 c.updateProjectionMatrix();sun.shadow.normalBias=r*.00055;
 sun.target.position.copy(point);sun.position.copy(point).addScaledVector(sunVec,r*2+110);
 sun.target.updateMatrixWorld();sun.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
}
function resize(){
 const w=innerWidth||1,h=innerHeight||1;
 camera.aspect=w/h;camera.updateProjectionMatrix();
 renderer.setPixelRatio(quality==='fast'?Math.min(1,devicePixelRatio)*.85:Math.min(devicePixelRatio,quality==='high'?2:1.35));
 renderer.setSize(w,h,false);renderer.shadowMap.enabled=quality!=='fast';renderer.shadowMap.needsUpdate=true;
}
resize();window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('boot').hidden=false;$('load').textContent='Näytönohjain palautuu…'});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
function skyDome(){
 // A tileable noise texture sampled along rays through two cloud layers.
 const s=256,a=new Uint8Array(s*s),seed=(()=>{let n=1911;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)>>>24)})();
 for(let i=0;i<a.length;i++)a[i]=seed();
 const tex=new T.DataTexture(a,s,s,T.RedFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,
 uniforms:{lightDir:{value:sunVec},ns:{value:tex},wind:{value:0}},
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`varying vec3 dir;
 uniform sampler2D ns;
 uniform vec3 lightDir;
 uniform float wind;
 float cloud(vec2 p){
   float f=0.,m=.51;
   for(int i=0;i<6;i++){f+=m*texture2D(ns,p).r;p=mat2(1.72,1.25,-1.25,1.72)*p+.432;m*=.51;}
   return f;
 }
 void main(){
   vec3 d=normalize(dir);float h=max(d.y,0.);
   float sun=max(dot(d,lightDir),0.);
   vec3 rim=vec3(.558,.665,.715);
   vec3 col=mix(rim,vec3(.048,.22,.52),pow(smoothstep(-.018,.8,h),.46));
   col+=vec3(.24,.21,.17)*pow(sun,9.);
   if(h>.006){
     vec2 p=d.xz/(h+.08)*.012+vec2(.082+wind,.29);
     float n=cloud(p);float alpha=smoothstep(.502,.682,n)*smoothstep(.012,.13,h);
     float val=smoothstep(.39,.72,n);
     vec3 cl=mix(vec3(.69,.76,.83),vec3(1.,.992,.96),.87-val*.61+.18*sun);
     col=mix(col,cl,alpha*.94);
   }
   col+=vec3(1.,.9,.7)*(.32*pow(sun,90.)+1.6*pow(sun,5100.));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`});
 const sky=new T.Mesh(new T.SphereGeometry(1600,36,22),m);
 sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);return sky;
}
const gardens=[[-52,-52],[-46,44],[83,-105],[74,115],[-59,-135],[95,202],[-38,192]];
const sky=skyDome(),terrain=makeLand(scene);
const simMats=new Map();
function simplifyMaterial(mat){
 if(mat.map||mat.transparent||!mat.isMeshStandardMaterial)return mat;
 const type=(mat.metalness>.15?'metal':mat.roughness<.42?'shiny':'matte')+mat.side;
 if(!simMats.has(type))simMats.set(type,new T.MeshStandardMaterial({vertexColors:true,metalness:mat.metalness>.15?.31:0,roughness:mat.roughness<.42?.28:mat.metalness>.15?.53:.84,side:mat.side}));
 return simMats.get(type);
}
// Transform the detailed parts into contiguous vertex buffers. Materials and textures remain shared.
function batch(model){
 model.updateMatrixWorld(true);
 const sets=new Map(),res=new T.Group();
 res.name=model.name;
 res.userData=model.userData;
 model.traverse(o=>{
   if(!o.isMesh||!o.visible)return;
   const mat=simplifyMaterial(o.material);
   if(!sets.has(mat))sets.set(mat,[]);
   sets.get(mat).push(o);
 });
 for(const [mat,parts] of sets){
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
   part.receiveShadow=true;part.castShadow=true;res.add(part);
 }
 return res;
}
function freeGroup(g){if(!g)return;g.removeFromParent();g.traverse(m=>{if(m.isMesh||m.isLine)m.geometry.dispose()})}
const farms=gardens.map(([x,z],i)=>{
 const b=batch(makeFarm(i));b.rotation.y=(x<0?1:-1)*PI*.5+Math.sin(i*17)*.11;b.position.set(x,height(x,z)-.06,z);scene.add(b);
 b.updateMatrixWorld(true);
 return {id:-1-i,kind:'farm',x,z,service:b.localToWorld(b.userData.service.clone()),model:b};
});

