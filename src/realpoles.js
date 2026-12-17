// The supplied FBX uses Z-up metres. The prepacked arrays use the game's
// Y-up frame. Geometry is shared until the renderer batches a whole pole.
// Closed surface of revolution based on the profile of Eristin_Valk.
// All skirts share their seams. Caps and the recessed seat share rim vertices.
const sdi38=(()=>{
 const g=new THREE.BufferGeometry(),p=[0,0,0],idx=[],steps=48;
 const profile=[[80,0],[88,0],[91,7],[81,21],[59,58],[60,63],[100,69],[104,74],[101,79],[66,96],[63,110],[108,117],[111,123],[108,131],[60,166],[54,184],[57,195],[48,204],[44,208],[44,215],[52,218],[55,229],[54,248],[49,259],[37,271],[29,276],[24,275],[19,269],[16,265],[11,260],[6,258]];
 for(const [r,h] of profile)for(let i=0;i<steps;i++){
   const a=2*Math.PI*i/steps;
   const x=r*Math.sin(a);
   // The top saddle runs parallel to the span. Keep a solid bed below it.
   const depth=1-Math.min(1,x*x/540);
   const y=h-Math.max(0,h-184)*depth*(40/74);
   p.push(x*.001,y*.001,r*.001*Math.cos(a));
 }
 const end=p.length/3;p.push(0,.218,0);
 for(let i=0;i<steps;i++){
   const j=(i+1)%steps;
   idx.push(0,1+j,1+i);
   for(let k=1;k<profile.length;k++){
     const a=1+(k-1)*steps+i,b=1+(k-1)*steps+j;
     idx.push(a,b,a+steps,b,b+steps,a+steps);
   }
   idx.push(end,end-steps+i,end-steps+j);
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setIndex(idx);g.computeVertexNormals();g.name='SDI-38';return g;
})();
const makeRealPole=(()=>{
  const meshes=new Map(),finishes=new Map(),woods=new Map();
  let maps=null,rod=null,block=null;
  function unpack16(str,signed){
    const raw=atob(str);
    const dst=signed?new Int16Array(raw.length/2):new Uint16Array(raw.length/2);
    for(let i=0;i<dst.length;i++)dst[i]=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
    return dst;
  }
  // Some legacy FBX pieces were open cylinders. Follow each separate
  // horizontal boundary ring (the three insulators share a mesh). Only fill
  // existing open ends, with flat normals and no lip above the source rim.
  function sealRims(geo){
    const attrs=geo.attributes,idx=Array.from(geo.index.array),pos=Array.from(attrs.position.array);
    const normal=Array.from(attrs.normal.array),uv=attrs.uv&&Array.from(attrs.uv.array);
    const canonical=new Map(),edges=new Map(),ids=[];
    for(let i=0;i<pos.length;i+=3){
      const k=pos.slice(i,i+3).join();
      if(!canonical.has(k))canonical.set(k,i/3);
      ids.push(canonical.get(k));
    }
    function edge(a,b){
      if(a===b)return;
      if(!edges.delete(b+','+a))edges.set(a+','+b,[a,b]);
    }
    for(let i=0;i<idx.length;i+=3){
      const a=ids[idx[i]],b=ids[idx[i+1]],c=ids[idx[i+2]];
      edge(a,b);edge(b,c);edge(c,a);
    }
    const next=new Map(edges.values());
    while(next.size){
      const first=next.keys().next().value,ring=[];
      let a=first;
      do{ring.push(a);const b=next.get(a);next.delete(a);a=b}while(next.has(a));
      const y=pos[first*3+1];
      if(a!==first||ring.length<3||ring.some(k=>pos[k*3+1]!==y))continue;
      let area=0,ox=0,oz=0;
      for(let j=0;j<ring.length;j++){
        const i=ring[j]*3,b=ring[(j+1)%ring.length]*3;
        ox+=pos[i];oz+=pos[i+2];area+=pos[i]*pos[b+2]-pos[b]*pos[i+2];
      }
      ox/=ring.length;oz/=ring.length;
      const base=pos.length/3,ny=area>0?1:-1;
      for(const i of ring){
        pos.push(pos[3*i],y,pos[3*i+2]);normal.push(0,ny,0);
        if(uv)uv.push(.5+(pos[3*i]-ox)*2,.5+(pos[3*i+2]-oz)*2);
      }
      for(let j=1;j<ring.length-1;j++)idx.push(base,base+j+1,base+j);
    }
    geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  }
  function geometry(id,offset=0){
    const [name,values,indices]=REAL_DATA.pieces[id];
    const wood=name==='Pylvas_Puu',key=wood?id+'_'+offset:id;
    if(meshes.has(key))return meshes.get(key);
    const a=unpack16(values,true),stride=wood?8:6,n=a.length/stride;
    const pos=new Float32Array(3*n),norm=new Float32Array(3*n),uv=wood?new Float32Array(2*n):null;
    for(let i=0,k=0;i<n;++i,k+=stride){
      pos[i*3]=a[k]/4096;
      pos[i*3+1]=a[k+1]/4096+6;
      pos[i*3+2]=a[k+2]/4096;
      norm[i*3]=a[k+3]/32767;
      norm[i*3+1]=a[k+4]/32767;
      norm[i*3+2]=a[k+5]/32767;
      if(wood){
        // Keep the post buried on sloping ground. Vary the exposed grain
        // while preserving the original cylinder unwrap and seam.
        if(pos[3*i+1]<0)pos[3*i+1]-=.24;
        uv[2*i]=a[k+6]/4096+offset*.137;
        uv[2*i+1]=a[k+7]/4096+offset*.373;
      }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(new T.BufferAttribute(unpack16(indices,false),1));
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.BufferAttribute(norm,3));
    if(wood)geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(wood||name==='Eristin_Valk'||name==='Hattu')sealRims(geo);
    meshes.set(key,geo);
    return geo;
  }
  function woodSurface(finish){
    const key=finish==='aged'?'aged':'treated';
    if(woods.has(key))return woods.get(key);
    if(!maps){
      const loader=new T.TextureLoader();
      const tex=channel=>{
        const t=loader.load(REAL_WOOD[channel]);
        t.wrapS=t.wrapT=T.RepeatWrapping;
        t.anisotropy=4;
        if(channel==='D')t.colorSpace=T.SRGBColorSpace;
        return t;
      };
      maps={map:tex('D'),normalMap:tex('N'),roughnessMap:tex('R')};
    }
    const mat=new T.MeshStandardMaterial({...maps,normalScale:new T.Vector2(.78,.78),
      color:0xffffff,roughness:.97,metalness:0});
    if(key==='treated')mat.color.setRGB(1.37,.94,.59);
    mat.name=key==='aged'?'Puu · sään harmaannuttama':'Puu · kyllästetty';
    woods.set(key,mat);
    return mat;
  }
  const palette={
    Hattu:[0x454947,.74,.38],Sinkitty:[0x9a9e9c,.57,.45],
    Pidike:[0x555d5e,.71,.37],Metalli:[0x424542,.74,.31],Tunnus:[0x686b66,.75,.22],
    Kupari:[0x856044,.58,.36],Muuntaja:[0x626e6b,.71,.27],
    'Jäähdytysripa':[0x53605f,.69,.32],'Läpivienti':[0x4c352d,.26,0],
    Kumi:[0x292a28,.87,0],Harussuoja:[0xe2a729,.67,0],
    Harussuoja_Musta:[0x242522,.8,0],Betoni:[0x989588,.97,0],
    Haruseristin:[0xc3bca9,.34,0],Ankkuri:[0x565651,.8,.42],
    Vaijeri:[0x737572,.49,.6],white:[0xefe9d8,.22,0],
    glass:[0x68a69a,.17,.07],brown:[0x684031,.25,0]
  };
  function material(name,n){
    if(name==='Pylvas_Puu')return woodSurface(n.finish);
    if(name==='Eristin'||name==='Eristin_Valk')name=n.ins==='glass'||n.ins==='brown'?n.ins:'white';
    if(!finishes.has(name)){
      const [color,roughness,metalness]=palette[name]||palette.Metalli;
      const m=new T.MeshStandardMaterial({color,roughness,metalness});
      if(['white','glass','brown'].includes(name))m.side=T.DoubleSide;
      m.name=name;
      finishes.set(name,m);
    }
    return finishes.get(name);
  }
  // Common clamp for outgoing low-voltage lines. Its socket is the game's
  // snap point. Put the transformer outlet behind the existing assembly.
  function cableSocket(root,transformer,i){
    if(!rod){rod=new T.CylinderGeometry(1,1,1,12);block=new T.BoxGeometry(1,1,1)}
    const y=(transformer?5.03:7.25)-.49*i,side=transformer?-1:1;
    const pad=(g,mat,x,dy,z,w,h,d)=>{
      const part=new T.Mesh(g,material(mat));
      part.position.set(x,y+dy,z*side);
      part.scale.set(w,h,d);
      root.add(part);
      return part;
    };
    pad(rod,'Sinkitty',0,0,0,transformer?.131:.122,.067,transformer?.131:.122);
    pad(block,'Sinkitty',.185,-.01,.108,.397,.05,.058);
    pad(block,'Metalli',.195,-.072,.106,.284,.026,.037).rotation.z=.34;
    pad(rod,'Metalli',.35,-.087,.108,.018,.171,.018);
    pad(block,'Kumi',.35,-.18,.108,.076,.091,.204);
    for(const z of [.046,.17])pad(block,'Sinkitty',.35,-.18,z,.09,.106,.022);
    return V(.35,y-.18,side*.108);
  }
  function realPole(n){
    const root=new T.Group();
    const tx=n.real==='transformer',corner=n.real==='corner';
    const variant='ABCD'.includes(n.variant)&&n.variant?.length===1?n.variant:'A';
    const source=tx?REAL_DATA.transformer.A:REAL_DATA[corner?'corner':'straight'][variant];
    const grain=(Math.abs(n.id||0)%4)*4+'ABCD'.indexOf(variant);
    root.name=tx?'20 kV · Pylväsmuuntamo':corner?'20 kV · Kulmapylväs '+variant:'20 kV · Kannatuspylväs '+variant;
    const append=(ids,transform)=>{
      for(const id of ids){
        const name=REAL_DATA.pieces[id][0];
        if(name==='Eristin_Valk'){
          for(const [x,y,z] of source.contacts){
            const unit=new T.Mesh(sdi38,material(name,n));
            unit.position.set(x,y-.23341,z);root.add(unit);
          }
          continue;
        }
        const mesh=new T.Mesh(geometry(id,grain),material(name,n));
        if(name==='Pylvas_Puu'||!tx&&ids===source.body&&name==='Sinkitty'){
          if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
          const {min,max}=mesh.geometry.boundingBox;
          if(name==='Pylvas_Puu')root.userData.footToTop=max.y;
          else root.userData.armWidth=max.x-min.x;
        }
        if(transform){mesh.matrixAutoUpdate=false;mesh.matrix.copy(transform)}
        root.add(mesh);
      }
    };
    append(source.body);
    const guys=n.guy??(source.stays.length===2?'double':source.stays.length===1?'single':'none');
    if(n.stays?.length||guys==='single'||guys==='double'){
      const count=guys==='double'?2:1;
      const stays=n.stays?n.stays.filter(a=>isOriginalStay(n,a)).map(a=>REAL_DATA.corner[a.ref[0]].stays[a.ref[1]]):
        source.stays.length===count?source.stays:REAL_DATA.corner[count===2?'A':'C'].stays;
      const cos=Math.cos(n.yaw||0),sin=Math.sin(n.yaw||0);
      const px=n.x||0,pz=n.z||0,h=height(px,pz);
      for(const {x,z,ids} of stays){
        // Each anchor follows the actual slope independently. A tiny shear
        // from the clamp to the anchor keeps every sleeve on its own cable.
        const dh=height(px+x*cos+z*sin,pz+z*cos-x*sin)-h;
        const k=dh/(x-.113);
        const shear=new T.Matrix4().set(1,0,0,0,k,1,0,-.113*k,0,0,1,0,0,0,0,1);
        append(ids,shear);
      }
    }
    root.userData.hv=source.contacts.map(p=>V(...p));
    if(!tx)root.userData.armPitch=source.contacts[1][0]-source.contacts[0][0];
    root.userData.rack=[0,1,2].map(i=>i<(n.runs||0)?cableSocket(root,tx,i):V(.35,(tx?4.85:7.07)-.49*i,tx?-.108:.108));
    root.userData.lv=root.userData.rack[0];
    return root;
  }
  realPole.woodSurface=woodSurface;
  return realPole;
})();
function isOriginalStay(n,a){
  if(!a.ref||!n.real||a.type!=='wire')return false;
  const orig=REAL_DATA.corner[a.ref[0]]?.stays[a.ref[1]];
  if(!orig)return false;
  const c=Math.cos(n.yaw||0),s=Math.sin(n.yaw||0);
  return Math.abs(a.lift-a.ref[2])<.001&&Math.hypot(a.dx-orig.x*c-orig.z*s,a.dz-orig.z*c+orig.x*s)<.002;
}
