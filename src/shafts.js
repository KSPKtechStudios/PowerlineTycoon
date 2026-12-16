// A low-resolution occlusion buffer keeps the original full-resolution
// multisampled view and the thin conductors intact. Only render near the sun.
const renderLandscape=(()=>{
 const viewDir=V(),screen=V(),saved=[],black=new T.MeshBasicMaterial({color:0,fog:false,side:T.DoubleSide});
 const cutouts=new WeakMap(),quad=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 let mask=null,scatter=null;
 const uniforms={occlusion:{value:null},scatterMap:{value:null},source:{value:new T.Vector2()},
   aspect:{value:1},strength:{value:0},tint:daylight.glow};
 const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const integrate=new T.ShaderMaterial({vertexShader,uniforms,depthTest:false,depthWrite:false,
 fragmentShader:`varying vec2 coord;
 uniform sampler2D occlusion;
 uniform vec2 source;
 uniform float aspect;
 void main(){
   vec2 travel=source-coord;
   float r=length(travel*vec2(aspect,1.));
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   float sum=0.;
   for(int i=0;i<48;i++){
     float t=(float(i)+jitter)/48.;
     vec2 q=coord+travel*t;
     float sky=texture2D(occlusion,q).r;
     sum+=sky*(.25+1.5*t);
   }
   float face=texture2D(occlusion,coord).r;
   float sunWindow=texture2D(occlusion,source).r;
   float cone=exp(-r*3.4);
   float lum=pow(sum/48.,2.55)*(.42+.58*sunWindow)*(.78+.22*face);
   gl_FragColor=vec4(min(1.,cone*(lum+.38*sunWindow*exp(-r*11.))),0.,0.,1.);
 }`});
 const combine=new T.ShaderMaterial({vertexShader,uniforms,depthTest:false,depthWrite:false,
   transparent:true,blending:T.AdditiveBlending,fragmentShader:`varying vec2 coord;
   uniform sampler2D scatterMap;
   uniform vec3 tint;
   uniform float strength;
   void main(){
     float light=texture2D(scatterMap,coord).r;
     gl_FragColor=vec4(sqrt(tint)*light*strength,1.);
   }`});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),integrate);
 plane.frustumCulled=false;quad.add(plane);
 const clearSky=new T.Color(0xffffff);
 function silhouette(o){
   if(!o.isMesh&&!o.isLine&&!o.isSprite)return;
   const mat=o.material;
   saved.push([o,mat,o.visible]);
   if(o===sky||o.userData.level===1||mat.transparent||o.isLine){o.visible=false;return}
   if(o.userData.level===-1)o.visible=true;
   if(mat.alphaTest&&mat.map){
     if(!cutouts.has(mat)){
       const m=new T.MeshBasicMaterial({color:0,alphaTest:mat.alphaTest,map:mat.map,fog:false,side:mat.side});
       m.onBeforeCompile=mat.onBeforeCompile;cutouts.set(mat,m);
     }
     o.material=cutouts.get(mat);
   }else o.material=black;
 }
 return function renderLandscape(photo=false){
   renderer.render(scene,camera);
   const clear=1-daylight.cover.value;
   if(daylight.horizon.value.g<.06||!shaftStrength||!photo&&quality==='fast'||clear<.15||!renderer.setRenderTarget)return;
   if(camera.getWorldDirection(viewDir).dot(sunVec)<.33)return;
   screen.copy(camera.position).addScaledVector(sunVec,100).project(camera);
   const edge=Math.max(Math.abs(screen.x),Math.abs(screen.y));
   if(edge>1.075)return;
   const width=canvas.width,height=canvas.height;
   const fraction=Math.min(.5,(photo||quality==='ultra'?1000:608)/Math.max(width,height));
   const w=Math.max(2,Math.round(width*fraction)),h=Math.max(2,Math.round(height*fraction));
   if(!mask){
     mask=new T.WebGLRenderTarget(w,h);
     scatter=new T.WebGLRenderTarget(w,h,{depthBuffer:false});
     uniforms.occlusion.value=mask.texture;uniforms.scatterMap.value=scatter.texture;
   }
   mask.setSize(w,h);scatter.setSize(w,h);
   uniforms.source.value.set(.5+.5*screen.x,.5+.5*screen.y);
   uniforms.aspect.value=width/height;
   uniforms.strength.value=shaftStrength*.007*clear*clamp((1.075-edge)*6,0,1)*(.98-.57*sunVec.y);
   const bg=scene.background,auto=renderer.autoClear,shadows=renderer.shadowMap.enabled;
   try{
     renderer.shadowMap.enabled=false;scene.background=clearSky;
     scene.traverse(silhouette);
     renderer.setRenderTarget(mask);renderer.render(scene,camera);
   }finally{
     for(const [o,m,v] of saved){o.material=m;o.visible=v}
     saved.length=0;scene.background=bg;renderer.shadowMap.enabled=shadows;renderer.setRenderTarget(null);
   }
   try{
     plane.material=integrate;renderer.setRenderTarget(scatter);renderer.render(quad,eye);
     plane.material=combine;renderer.setRenderTarget(null);renderer.autoClear=false;renderer.render(quad,eye);
   }finally{renderer.setRenderTarget(null);renderer.autoClear=auto}
 };
})();
