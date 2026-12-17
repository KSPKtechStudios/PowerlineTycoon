// The supplied FBX uses Z-up metres. The prepacked arrays use the game's
// Y-up frame. Geometry is shared until the renderer batches a whole pole.
const makeRealPole=(()=>{
  const meshes=new Map(),finishes=new Map(),woods=new Map();
  let maps=null,rod=null,block=null;
  function unpack16(str,signed){
    const raw=atob(str);
    const dst=signed?new Int16Array(raw.length/2):new Uint16Array(raw.length/2);
    for(let i=0;i<dst.length;i++)dst[i]=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
    return dst;
  }
  // Follow each boundary ring separately. No overhang or new outline.
  // Limit wood and ceramics to level rims, and metal to small end faces.
  function sealRims(geo,smallEnds=false){
    const attrs=geo.attributes,idx=Array.from(geo.index.array),pos=Array.from(attrs.position.array);
    const normal=Array.from(attrs.normal.array),uv=attrs.uv&&Array.from(attrs.uv.array);
    const canonical=new Map(),edges=new Map(),ids=[];
    for(let i=0;i<pos.length;i+=3){
      const k=pos.slice(i,i+3).join();
      if(!canonical.has(k))canonical.set(k,i/3);
      ids.push(canonical.get(k));
    }
    // Several tube ends can share vertices after 16-bit packing.
    // Count directed edges rather than losing all but one outgoing edge.
    function edge(a,b){
      if(a===b)return;
      const inverse=edges.get(b+','+a);
      if(inverse){
        if(!--inverse.count)edges.delete(b+','+a);
      }else{
        const key=a+','+b,entry=edges.get(key)||{a,b,count:0};
        entry.count++;edges.set(key,entry);
      }
    }
    for(let i=0;i<idx.length;i+=3){
      const a=ids[idx[i]],b=ids[idx[i+1]],c=ids[idx[i+2]];
      edge(a,b);edge(b,c);edge(c,a);
    }
    const next=new Map();
    for(const {a,b,count} of edges.values()){
      if(!next.has(a))next.set(a,[]);
      for(let j=0;j<count;j++)next.get(a).push(b);
    }
    while(next.size){
      const first=next.keys().next().value,ring=[];
      let a=first;
      do{
        ring.push(a);
        const outs=next.get(a);
        let index=0;
        if(outs.length>1&&ring.length>1){
          // Continue around the rim, not across the mouth of a crossing tube.
          const prev=V().fromArray(pos,3*ring[ring.length-2]);
          const pivot=V().fromArray(pos,3*a);
          const unit=prev.sub(pivot).normalize();
          let best=Infinity;
          for(let j=0;j<outs.length;j++){
            const to=V().fromArray(pos,3*outs[j]).sub(pivot).normalize();
            const score=outs[j]===first?-1:Math.abs(to.dot(unit));
            if(score<best){best=score;index=j}
          }
        }
        const b=outs.splice(index,1)[0];if(!outs.length)next.delete(a);
        a=b;
      }while(a!==first&&next.has(a));
      const y=pos[first*3+1];
      if(a!==first||ring.length<3)continue;
      if(!smallEnds&&ring.some(k=>pos[k*3+1]!==y))continue;
      // FBX cables may end on oblique planes. Only cap small, planar,
      // convex end rings, never gaps between separate components.
      const points=ring.map(k=>V().fromArray(pos,3*k));
      const centre=points.reduce((c,p)=>c.add(p),V()).multiplyScalar(1/ring.length);
      const n=V(),radius=Math.max(...points.map(p=>p.distanceTo(centre)));
      const rel=points.map(p=>p.clone().sub(centre));
      for(let i=0;i<rel.length;i++)n.add(V().crossVectors(rel[(i+1)%rel.length],rel[i]));
      if(n.lengthSq()<1e-16)continue;
      n.normalize();
      if(smallEnds&&(radius>.055||rel.some((v,i)=>Math.abs(n.dot(v))>.00125||
         V().crossVectors(rel[(i+1)%rel.length],v).dot(n)<-1e-9)))continue;
      const base=pos.length/3;
      for(const i of ring){
        pos.push(pos[3*i],pos[3*i+1],pos[3*i+2]);normal.push(n.x,n.y,n.z);
        if(uv)uv.push(.5+(pos[3*i]-centre.x)*2,.5+(pos[3*i+2]-centre.z)*2);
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
    geo.name=name;
    if(wood||name==='Hattu')sealRims(geo);
    meshes.set(key,geo);
    return geo;
  }
  // A single FBX object holds three porcelain bodies and a separate object
  // holds their clips. Reuse those faces, including all split normals. The
  // objects on stock poles keep their original, complete index buffers.
  const displayMeshes=new WeakMap(),singles=new Map();
  function forDisplay(geo){
    const smallEnds=['Vaijeri','Sinkitty','Kupari'].includes(geo.name)||geo.userData.fitting==='ring';
    if(geo.name!=='Eristin_Valk'&&!smallEnds)return geo;
    if(!displayMeshes.has(geo)){
      const opaque=geo.clone();
      // Only the two flat end loops of the FBX bell are open. Draw the
      // existing rims as faces in the render buffer, never edit the asset.
      sealRims(opaque,smallEnds);
      displayMeshes.set(geo,opaque.index.count===geo.index.count?geo:opaque);
    }
    return displayMeshes.get(geo);
  }
  function section(id,contacts,i){
    const key=id+':'+i;
    if(singles.has(key))return singles.get(key);
    const all=geometry(id),pos=all.attributes.position,norm=all.attributes.normal;
    const min=i?(contacts[i-1][0]+contacts[i][0])/2:-Infinity;
    const max=i<2?(contacts[i][0]+contacts[i+1][0])/2:Infinity;
    const out=new T.BufferGeometry(),indices=[],vertices=[],normals=[],map=new Map();
    for(let k=0;k<all.index.count;k+=3){
      const x=pos.getX(all.index.getX(k));
      if(x<min||x>=max)continue;
      for(let j=k;j<k+3;j++){
        const a=all.index.getX(j);
        if(!map.has(a)){
          map.set(a,map.size);
          vertices.push(pos.getX(a),pos.getY(a),pos.getZ(a));
          normals.push(norm.getX(a),norm.getY(a),norm.getZ(a));
        }
        indices.push(map.get(a));
      }
    }
    out.name=all.name;
    out.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    out.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    out.setIndex(indices);out.computeBoundingBox();
    singles.set(key,out);return out;
  }
  function unit(source=REAL_DATA.straight.A,i=1){
    const part=name=>section(source.body.find(id=>REAL_DATA.pieces[id][0]===name),source.contacts,i);
    const insulator=part('Eristin_Valk'),clip=part('Pidike');
    const contact=V(...source.contacts[i]),base=contact.clone();
    base.y=insulator.boundingBox.min.y;
    return {insulator,clip,base,contact};
  }
  function mountSDI(root,seat,rotation,ins='sdi',part=unit()){
    const {insulator,clip,base,contact}=part;
    for(const g of [insulator,clip]){
      const item=new T.Mesh(g,material(g.name,{ins}));
      if(rotation)item.quaternion.copy(rotation);
      item.position.copy(seat).sub(base.clone().applyQuaternion(item.quaternion));
      root.add(item);
    }
    const p=contact.clone().sub(base);
    if(rotation)p.applyQuaternion(rotation);
    return p.add(seat);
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
      if(['white','glass','brown'].includes(name)){
        m.side=T.DoubleSide;m.shadowSide=T.BackSide;m.userData.fixed=true;
      }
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
    const individual=!tx&&(n.mods?.pins||n.ins==='tp');
    const append=(ids,transform)=>{
      for(const id of ids){
        const name=REAL_DATA.pieces[id][0];
        if(individual&&(name==='Eristin_Valk'||name==='Pidike'))continue;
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
    if(individual)root.userData.hv=source.contacts.map((xyz,i)=>{
      const part=unit(source,i),ins=n.mods?.pins?.[i]||n.ins;
      if(ins!=='tp')return mountSDI(root,part.base,null,ins,part);
      const seat=part.base.clone();seat.y+=.093;
      fitting(root,'tp',fitting.tp,seat.x,seat.y,seat.z);
      return seat.add(V(seat.x<0?-.051:.051,.03,0));
    });
    if(!tx)root.userData.armPitch=source.contacts[1][0]-source.contacts[0][0];
    root.userData.rack=[0,1,2].map(i=>i<(n.runs||0)?cableSocket(root,tx,i):V(.35,(tx?4.85:7.07)-.49*i,tx?-.108:.108));
    root.userData.lv=root.userData.rack[0];
    return root;
  }
  realPole.woodSurface=woodSurface;
  realPole.forDisplay=forDisplay;
  realPole.mountSDI=mountSDI;
  realPole.unit=unit;
  return realPole;
})();
function isOriginalStay(n,a){
  if(!a.ref||!n.real||a.type!=='wire')return false;
  const orig=REAL_DATA.corner[a.ref[0]]?.stays[a.ref[1]];
  if(!orig)return false;
  const c=Math.cos(n.yaw||0),s=Math.sin(n.yaw||0);
  return Math.abs(a.lift-a.ref[2])<.001&&Math.hypot(a.dx-orig.x*c-orig.z*s,a.dz-orig.z*c+orig.x*s)<.002;
}
