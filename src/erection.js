// Only the render materials change. Picking, snapping and saves always see
// the finished meshes, even if the player immediately starts the next span.
const {constructionMotion,stepConstruction,finishConstruction}=(()=>{
 const cache=new WeakMap();
 const rise=305,settle=320;
 let active=null;

 // Retain a couple of variants per shared base material to keep the shader
 // programs warm without keeping any pole or span geometry alive.
 function takeMaterial(base,cable,value){
   let pool=cache.get(base);
   if(!pool){pool=[];cache.set(base,pool)}
   const reuse=pool.pop();
   if(reuse){reuse.uniform.value=value;return reuse}
   const mat=base.clone(),uniform={value};
   mat.customProgramCacheKey=()=>base.customProgramCacheKey()+(cable?'|stringing':'|erection');
   mat.onBeforeCompile=(shader,renderer)=>{
     // Keep the distance-dependent conductor thickness from makeReadable.
     base.onBeforeCompile(shader,renderer);
     shader.uniforms.uWorks=uniform;
     shader.uniforms.uWorksBase=entry.baseHeight;
     const header='uniform float uWorksBase; uniform vec3 uWorks;\nvarying float vSweep;\n';
     const begin='#include <begin_vertex>';
     // TubeGeometry.uv.x runs end to end on every phase and AMKA strand.
     // Lift the existing catenary towards a taut guide. A travelling release
     // lets each section settle independently, with both ends pinned.
     const motion=cable?`
       float age = uWorks.x - uv.x * uWorks.y;
       float ms = max(age, 0.0);
       float response = exp(-0.013 * ms) * cos(0.021 * ms)
                      * (1.0 - smoothstep(220.0, 320.0, ms));
       transformed.y += uWorks.z * 4.0 * uv.x * (1.0 - uv.x) * response;
       vSweep = age * 0.018;
     `:'vSweep = uWorks.x - ((modelMatrix * vec4(position,1.0)).y - uWorksBase);';
     shader.vertexShader=header+shader.vertexShader.replace(begin,begin+'\n'+motion);
     const clip='#include <clipping_planes_fragment>',output='#include <opaque_fragment>';
     const hide=cable?'if (uWorks.x < 0.0) discard;':'if (uWorks.y > 0.5 && vSweep < 0.0) discard;';
     shader.fragmentShader=header+shader.fragmentShader
       .replace(clip,clip+'\n'+hide)
       .replace(output,`
         float rim = 1.0 - smoothstep(0.0, 0.43, abs(vSweep));
         outgoingLight = mix(outgoingLight, vec3(1.0, 0.54, 0.09), 0.86 * rim);
         `+output);
   };
   const entry={base,mat,uniform,pool,baseHeight:{value:0}};
   return entry;
 }

 function animate(root,cable,delay,duration,value){
   const variants=new Map(),original=[];
   for(const mesh of root.children){
     const base=mesh.material;
     if(!variants.has(base))variants.set(base,takeMaterial(base,cable,value));
     variants.get(base).baseHeight.value=root.position.y;
     original.push({mesh,base,cast:mesh.castShadow});
     mesh.material=variants.get(base).mat;
     if(!cable&&value.y)mesh.castShadow=false;
   }
   active.jobs.push({cable,delay,duration,value,original,variants});
 }
 function restore(job){
   for(const {mesh,base,cast} of job.original){
     mesh.material=base;
     mesh.castShadow=cast;
   }
   for(const item of job.variants.values()){
     if(item.pool.length<2)item.pool.push(item);
     else item.mat.dispose();
   }
 }
 function finishConstruction(){
   if(!active)return;
   for(const job of active.jobs)restore(job);
   if(active.shadows)renderer.shadowMap.needsUpdate=true;
   active=null;
 }
 function stepConstruction(now){
   if(!active)return;
   if(reducedMotion())return finishConstruction();
   const {jobs,start}=active;
   let rising=false;
   for(let i=jobs.length-1;i>=0;i--){
     const job=jobs[i],t=now-start-job.delay;
     if(t>=job.duration){
       restore(job);jobs.splice(i,1);
     }else if(job.cable){
       job.value.x=t;
     }else{
       rising=true;
       const p=clamp(t/rise,0,1);
       job.value.x=-1+(job.value.z+1.5)*p*(1.6-.6*p);
     }
   }
   if(!rising&&active.shadows){
     // One shadow refresh for the whole run, never one per frame.
     renderer.shadowMap.needsUpdate=true;active.shadows=false;
   }
   if(!jobs.length)active=null;
 }
 function constructionMotion(nodes=[],edges=[]){
   finishConstruction();
   if(reducedMotion()||(!nodes.length&&!edges.length))return;
   active={jobs:[],start:performance.now(),shadows:false};
   const ready=new Map(),newKeys=new Set(edges.map(edgeKey));
   const stagger=Math.min(82,235/Math.max(1,nodes.length-1));
   nodes.forEach((n,i)=>{
     const root=parts.get(n.id)?.root;
     if(!root)return;
     // A splice on an existing line must support its old wires immediately.
     const reveal=!adj(n.id).some(e=>!newKeys.has(edgeKey(e)));
     const top=Math.max(...root.children.filter(m=>m.userData.level!==1).map(m=>m.geometry.boundingBox.max.y));
     const delay=i*stagger;
     animate(root,false,delay,rise,V(-1,reveal?1:0,top));
     if(reveal){active.shadows=true;ready.set(n.id,delay+rise)}
   });
   edges.forEach((edge,i)=>{
     const group=spans.get(edgeKey(edge));
     if(!group)return;
     const delay=Math.max(ready.get(edge.a)||0,ready.get(edge.b)||0,
       i*Math.min(125,330/Math.max(1,edges.length-1)));
     const travel=165+edge.length*1.35;
     const sag=clamp(edge.length**2*(edge.v===.23?.00079:.00057),.085,3.8);
     animate(group,true,delay,travel+settle,V(-1,travel,.72*sag));
   });
   stepConstruction(active.start);
 }
 return {constructionMotion,stepConstruction,finishConstruction};
})();
