// Shared buffers from the nine supplied GLBs. +Y up, dimensions in metres.
const fitting=(()=>{
 const T=THREE,cache=new Map(),finishes=new Map();
 function decode(key){
   const [vertices,triangles,bytes]=workshopData[key];
   function decodeBytes(str){
     const data=atob(str),out=new Uint8Array(data.length);
     for(let i=0;i<out.length;i++)out[i]=data.charCodeAt(i);
     return out.buffer;
   }
   const a=new DataView(decodeBytes(vertices)),count=a.byteLength/16,wood=['pine','kelo','cu'].includes(key);
   const p=[],n=[],uv=[],g=new T.BufferGeometry();
   for(let i=0;i<count;i++){
     const x=a.getFloat32(i*16,true),y=a.getFloat32(i*16+4,true),z=a.getFloat32(i*16+8,true);
     p.push(x,y,z);
     if(wood)uv.push(.5+Math.atan2(x,z)/(2*Math.PI),.1+y*.082);
     for(let k=0;k<3;k++)n.push(a.getInt8(i*16+12+k)/127);
   }
   const source=new (bytes===4?Uint32Array:Uint16Array)(decodeBytes(triangles));
   const indices=wood?new Uint32Array(source):source;
   const seam=new Map();
   // Duplicate vertices on the back of the trunk so bark never stretches over the seam.
   if(wood)for(let i=0;i<indices.length;i+=3){
     const u=[0,1,2].map(j=>uv[indices[i+j]*2]);
     if(Math.max(...u)-Math.min(...u)<.5)continue;
     u.forEach((v,j)=>{if(v<.5){const k=indices[i+j];if(!seam.has(k)){seam.set(k,uv.length/2);uv.push(v+1,uv[k*2+1]);p.push(...p.slice(k*3,k*3+3));n.push(...n.slice(k*3,k*3+3))}
       indices[i+j]=seam.get(k)}});
   }
   for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2]])if(data.length)g.setAttribute(name,new T.Float32BufferAttribute(data,size));
   g.setIndex(new T.BufferAttribute(indices,1));g.normalizeNormals();g.computeBoundingBox();g.computeBoundingSphere();g.userData.fitting=key;return g;
 }
 // Beyond the close camera range, use a small lathed silhouette for each fitting.
 const simplified=new Map();
 function proxy(key){
   if(simplified.has(key))return simplified.get(key);
   const shapes=[];
   const tube=(r1,r2,h,y,x=0,z=0)=>shapes.push(new T.CylinderGeometry(r1,r2,h,10).translate(x,y,z));
   if(key==='elbow'){
     shapes.push(new T.BoxGeometry(2.35,.08,.08).translate(0,-.075,.143));
     for(const x of [-1.14,0,1.14])shapes.push(new T.BoxGeometry(.07,.4,.07).translate(x,-.29,.143));
   }else if(key==='roller')shapes.push(new T.BoxGeometry(.119,.123,.048).translate(0,-.046,0));
   else if(key==='housing')shapes.push(new T.BoxGeometry(.71,.15,.32).translate(.29,.094,0));
   else if(key==='lens')shapes.push(new T.BoxGeometry(.32,.01,.25).translate(.47,.007,0));
   else if(['arc','reflector','bumper','seal'].includes(key))return [];
   else if(key==='arm'){
     shapes.push(new T.BoxGeometry(1.3,.06,.06).translate(0,-.03,.123),new T.BoxGeometry(.06,1,.04).translate(0,.5,.121));
   }else if(key.startsWith('pin'))tube(.011,.011,.26,.085);
   else if(key==='cap')tube(.101,.107,.04,10);
   else if(['kelo','cu','pine'].includes(key))tube(.096,.14,11.8,4.1);
   else if(key==='stay')tube(.042,.042,.177,0);
   else if(key==='tp'){tube(.04,.053,.17,-.022);for(const y of [.029,-.035,-.086])tube(.051,.073,.028,y)}
   else if(key==='disc')tube(.051,.087,.05,-.114);
   else if(key==='ring')tube(.014,.015,.069,-.021);
   else if(key==='bottom')tube(.014,.012,.084,-.29);
   else tube(.025,.013,.105,-.099);
   simplified.set(key,shapes);return shapes;
 }
 part.proxy=proxy;
 function part(parent,key,material,x=0,y=0,z=0){
   if(!cache.has(key))cache.set(key,decode(key));
   const mesh=new T.Mesh(cache.get(key),material);parent.add(mesh);mesh.position.set(x,y,z);return mesh;
 }
 part.timber=key=>{
   if(!finishes.has(key)){
    const mat=makeRealPole.woodSurface('aged').clone();
    mat.color.setRGB(...({pine:[.96,.98,.61],cu:[1.65,.83,.39],kelo:[.83,.88,.95]})[key]);mat.normalScale.setScalar(key==='kelo'?1.25:.72);finishes.set(key,mat);
   }
   return finishes.get(key);
 };
 part.glass=new T.MeshStandardMaterial({color:0x5ca896,roughness:.12,metalness:.08});
 part.tp=new T.MeshStandardMaterial({color:0xeee9da,roughness:.18});
 part.steel=new T.MeshStandardMaterial({color:0xaeb8bc,metalness:.58,roughness:.36});
 part.dark=new T.MeshStandardMaterial({color:0x4d565b,metalness:.6,roughness:.36});
 return part;
})();
