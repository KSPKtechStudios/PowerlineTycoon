// The light's socket in the supplied SON model sits at its local origin.
const streetLights=(()=>{
 const mat=(color,metalness,roughness,extras={})=>{
   const m=new T.MeshStandardMaterial({color,metalness,roughness,...extras});
   m.userData.fixed=true;return m;
 };
 const housing=mat(0x758087,.47,.42,{side:T.DoubleSide}),reflector=mat(0xd5dfe6,.79,.18,{side:T.DoubleSide});
 const seal=mat(0x282929,.05,.79),arc=mat(0xfaf0d8,0,.25),lens=mat(0xdde8ee,.09,.13,{transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
 const metal=mat(0x8c9497,.54,.42),warm=new T.Color(0xff912e);
 const tube=new T.CylinderGeometry(1,1,1,16),ring=new T.CylinderGeometry(.145,.145,.075,24);
 const grad=document.createElement('canvas');grad.width=grad.height=128;
 const c=grad.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
 ['#fff','#ffdf9cc5','#ffae4e56','#fe812416','#ff842100'].forEach((col,i)=>g.addColorStop([0,.045,.147,.46,1][i],col));
 c.fillStyle=g;c.fillRect(0,0,128,128);
 const halo=new T.SpriteMaterial({map:new T.CanvasTexture(grad),color:0xffc475,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
 const pool=[],targets=[],windows=new Set();
 for(const house of houseTypes)house.traverse(o=>{if(o.material?.name==='Ikkunalasi')windows.add(o.material)});
 function mount(raw,n){
   const m=n.mods||{};if(!m.lamp)return;
   const body=new T.Group();raw.add(body);
   const maxHeight=n.tx==='tower'?6.8:raw.userData.footToTop-.25;
   const y=clamp(m.lightHeight??(n.v===.23?6.6:7.9),3.5,maxHeight);
   const arm=m.lightArm??2.3,dir=(m.lightAngle??180)*PI/180;
   body.rotation.y=dir;
   body.position.set(paired(n)?(n.pole==='a'?.115+(maxHeight+.25-y)*.122:.99):0,y,n.tx==='tower'?1.84:0);
   function bar(a,b,r){
     const piece=new T.Mesh(tube,metal),v=b.clone().sub(a);
     piece.position.lerpVectors(a,b,.5);piece.scale.set(r,v.length(),r);
     piece.quaternion.setFromUnitVectors(UP,v.normalize());body.add(piece);
   }
   for(const h of [-.54,0]){
     const band=new T.Mesh(ring,metal);band.position.y=h;body.add(band);
     bar(V(0,h,0),V(.19,h,0),.051);
   }
   bar(V(.16,-.6,0),V(.16,.05,0),.047);
   bar(V(.16,-.54,0),V(arm*.64,.21,0),.025);
   bar(V(.16,0,0),V(arm-.15,.37,0),.041);
   bar(V(arm-.15,.37,0),V(arm,.44,0),.037);
   bar(V(arm,.44,0),V(arm,.55,0),.03);
   for(const [key,material] of Object.entries({housing,reflector,seal,lens,arc}))fitting(body,key,material,arm,.55,0);
   body.updateMatrix();raw.userData.lamp=V(arm+.47,.547,0).applyMatrix4(body.matrix);
 }
 function tick(dt){
   const power=clamp(1-(daylight.horizon.value.g-.045)*8,0,1);
   arc.emissive.copy(warm).multiplyScalar(power*6);
   lens.emissive.copy(warm).multiplyScalar(power*2.7);lens.opacity=.24+.57*power;
   halo.opacity=power*.85;
   for(const pane of windows)pane.emissive.setRGB(.63*power,.35*power,.11*power);
   targets.length=0;
   for(const o of scene.children){
     if(!o.visible||!o.userData.lamp)continue;
     let glow=o.children.find(x=>x.isSprite);
     if(!glow&&power>0){
       glow=new T.Sprite(halo);glow.position.copy(o.userData.lamp);glow.position.y-=.036;glow.scale.setScalar(2.6);o.add(glow);
     }
     if(glow)glow.visible=power>.003;
     if(power<=.003)continue;
     const pos=o.localToWorld(o.userData.lamp.clone());
     const d=pos.distanceToSquared(camera.position);
     if(d<180*180)targets.push({pos,d});
   }
   targets.sort((a,b)=>a.d-b.d);
   const limit=quality==='fast'?2:quality==='ultra'?6:4;
   if(targets.length)while(pool.length<limit){
     const lamp=new T.SpotLight(0xff982f,0,22,1.04,.8,2);
     pool.push(lamp);scene.add(lamp,lamp.target);
   }
   pool.forEach((light,i)=>{
     const v=targets[i];light.visible=i<limit&&!!v;
     if(!light.visible)return;
     light.position.copy(v.pos);light.target.position.copy(v.pos);light.target.position.y-=8;
     light.intensity=165*power;
   });
 }
 return {mount,tick,pool,materials:{housing,reflector,seal,lens,arc}};
})();
