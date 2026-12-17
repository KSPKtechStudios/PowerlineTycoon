// Traffic lives in world coordinates. Reconstruct the visible part of each
// lane from an index and distance, so camera jumps never drag cars along.
const traffic=(()=>{
 const cars=new T.Group(),models=[],active=new Map(),idle=[];
 cars.name='Maantieliikenne';scene.add(cars);
 let travelled=0,density=1;
 try{const pref=localStorage.getItem('linjamaa.traffic');if(['0','1','2'].includes(pref))density=+pref}catch{}
 const metal=(color,roughness=.38,metalness=.46)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const rubber=metal(0x171b1f,.85,0),glass=metal(0x243546,.2,.3),chrome=metal(0x9ea5ad),black=metal(0x23282d,.65,.1);
 const lamp=metal(0xfaf2d4),tail=metal(0xb90e0b),plate=metal(0xf3f0e2,.68,0),amber=metal(0xfc9b21,.48,.04);
 lamp.userData.fixed=tail.userData.fixed=true;
 const cube=new T.BoxGeometry(1,1,1),tyre=new T.CylinderGeometry(1,1,1,20).rotateZ(Math.PI/2);
 const paints=[0x9a2521,0xe4e4dd,0x354e6e,0xd18c2d,0xc0c7ca,0x253734];
 function vehicle(index){
   const group=new T.Group(),paint=metal(paints[index]),van=index===1||index===3,wagon=index===0||index===5;
   const rear=van?-2.65:wagon?-2.33:-2.06,roof=van?2.54:wagon?1.59:1.47;
   function add(g,m,x=0,y=0,z=0,w=1,h=1,d=1){
     const f=new T.Mesh(g,m);f.position.set(x,y,z);f.scale.set(w,h,d);group.add(f);return f;
   }
   const box=(...a)=>add(cube,...a);
   // Each station describes the lower and upper edges of a transverse section.
   function shell(mat,rows){
     const p=[],indices=[];
     rows.forEach(([z,y0,w0,y1,w1],k)=>{
       p.push(-w0,y0,z,w0,y0,z,w1,y1,z,-w1,y1,z);
       if(k)for(let i=0;i<4;i++){
         const a=(k-1)*4+i,b=(k-1)*4+(i+1)%4;
         indices.push(a,b,b+4,a,b+4,a+4);
       }
     });
     const last=rows.length*4-4;
     indices.push(0,2,1,0,3,2,last,last+1,last+2,last,last+2,last+3);
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);
     const flat=g.toNonIndexed();flat.computeVertexNormals();add(flat,mat);
   }
   shell(paint,[[rear,.33,.79,.97,.8],[rear+.15,.23,.875,1.05,.89],[1.35,.23,.875,1.01,.88],[2.12,.27,.87,.88,.835],[2.25,.36,.78,.79,.765]]);
   const aft=van?rear+.03:wagon?rear+.08:-1.64,upper=aft+(van?.04:wagon?.32:.76),nose=van?.62:.39;
   shell(glass,[[aft,.985,.83,1.02,.824],[upper,.99,.866,roof-.045,.728],[nose,.99,.86,roof-.045,.728],[1.33,.967,.83,1.018,.811]]);
   box(paint,0,roof-.04,(upper+nose)/2,1.477,.098,nose-upper+.05);
   box(black,0,.343,2.185,1.59,.138,.144);box(black,0,.37,rear,1.58,.14,.12);
   box(rubber,0,.61,2.237,.98,.277,.047);
   for(let i=0;i<3;i++)box(chrome,0,.58+i*.066,2.265,.82,.014,.017);
   for(const z of [2.28,rear-.056])box(plate,0,.47,z,.45,.116,.024);
   if(van){
     box(paint,0,(roof+1)/2,(aft-.51)/2,1.77,roof-1,-.51-aft);
     box(chrome,0,roof+.1,-.96,1.34,.116,2.07);
     for(const side of [-1,1])box(black,side*.4,roof+.173,-1.05,.058,.06,2.8);
     box(amber,0,roof+.122,.31,.76,.158,.22);
     box(black,0,1.63,aft-.022,.022,1.4,.015);
   }
   for(const side of [-1,1]){
     box(black,side*.879,.45,-.08,.04,.07,2.18);
     box(paint,side*.965,1.085,.94,.198,.115,.194);
     box(lamp,side*.628,.706,2.229,.394,.124,.091).rotation.y=.29*side;
     box(tail,side*.669,.818,rear-.014,.239,van?.365:.178,.069);
     box(black,side*.8,(roof+1)/2,-.44,.084,roof-1,.088).rotation.z=.21*side;
     box(chrome,side*.89,.93,-.271,.03,.046,.16);
     if(wagon)box(black,side*.63,roof+.059,-.8,.062,.047,1.85);
     if(van){
       box(black,side*.895,1.22,-1.56,.022,.12,2.08);
       box(amber,side*.895,1.36,-1.56,.022,.073,2.08);
     }
     for(const z of [rear+.82,1.43]){
       add(tyre,rubber,side*.808,.338,z,.251,.338,.338);
       add(tyre,chrome,side*.931,.338,z,.02,.224,.224);
       add(tyre,black,side*.942,.338,z,.022,.132,.132);
       add(tyre,chrome,side*.955,.338,z,.018,.065,.065);
     }
   }
   const result=batch(group);
   for(const m of result.children)m.castShadow=false;
   return result;
 }
 const haze=document.createElement('canvas');haze.width=haze.height=96;
 const ctx=haze.getContext('2d'),g=ctx.createRadialGradient(48,48,1,48,48,48);
 g.addColorStop(0,'#fff');g.addColorStop(.58,'#ffffffa8');g.addColorStop(1,'#ffffff00');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const halo=new T.CanvasTexture(haze),base=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const shadow=new T.MeshBasicMaterial({map:halo,color:0x101421,transparent:true,opacity:.77,depthWrite:false});
 const spill=new T.MeshBasicMaterial({map:halo,color:0xffe6bc,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 function allocate(){
   const obj=new T.Group();
   for(const [mat,w,h,z] of [[shadow,3.54,7,0],[spill,4.7,9,5.55]]){
     const f=new T.Mesh(base,mat);f.scale.set(w,1,h);f.position.set(0,.039,z);obj.add(f);
   }
   cars.add(obj);return obj;
 }
 function point(i,d,z){
   const x=roadX(z,i)-1.57*d;
   return V(x,height(x,z)+.095,z);
 }
 function tick(dt,pace){
   cars.visible=!!density;if(!density)return;
   travelled+=dt*14.6*Math.min(2,pace);
   const cx=view.x,cz=view.z,limit=quality==='fast'?150:270;
   const night=clamp((1.22-sun.intensity)/.83,0,1);
   lamp.emissive.setRGB(.47+night*3,.41+night*2.7,.32+night*2.3);
   tail.emissive.setRGB(.13+night,.002,.001);spill.opacity=night*.4;
   const used=new Set();
   for(let i=Math.ceil((cx-limit-100)/640);i<=Math.floor((cx+limit+100)/640);i++){
     for(const d of [-1,1]){
       const spacing=density===2?81:154,offset=(d>0?34:-67)+d*travelled*(d>0?1:.92);
       for(let j=Math.ceil((cz-limit-offset)/spacing)-1;j<=Math.floor((cz+limit-offset)/spacing)+1;j++){
         const z=j*spacing+offset+Math.sin(j*25+i*5)*spacing*.19;
         if(Math.abs(z-cz)>limit||Math.abs(roadX(z,i)-cx)>limit)continue;
         const key=i+'/'+d+'/'+j,type=Math.abs(i*13+j*5+(d>0?1:4))%paints.length;
         used.add(key);
         let obj=active.get(key);
         if(!obj){
           obj=idle.pop()||allocate();
           if(obj.userData.type!==type){
             if(obj.children[2])obj.remove(obj.children[2]);
             models[type]??=vehicle(type);obj.add(models[type].clone());obj.userData.type=type;
           }
           active.set(key,obj);obj.visible=true;
         }
         const a=point(i,d,z-1.42*d),b=point(i,d,z+1.42*d);
         obj.position.copy(a).lerp(b,.5);obj.lookAt(b);obj.children[1].visible=night>.01;
       }
     }
   }
   for(const [id,obj] of active)if(!used.has(id)){obj.visible=false;idle.push(obj);active.delete(id)}
 }
 function setDensity(n){density=n;try{localStorage.setItem('linjamaa.traffic',String(n))}catch{}}
 return {tick,cars,setDensity,get density(){return density}};
})();
