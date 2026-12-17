// All model dimensions are in scene metres. Electrical anchors are local to the root.
// End faces need flat normals of their own. Keep the longitudinal UV at
// 0/1 so construction and aluminium strand shading reach both terminals.
function closedTube(curve,segments,radius,sides){
 const g=new T.TubeGeometry(curve,segments,radius,sides,false);
 const last=segments*(sides+1),count=g.attributes.position.count;
 for(const [name,attr] of Object.entries(g.attributes)){
   const size=attr.itemSize,buf=new Float32Array((count+2*sides)*size);
   buf.set(attr.array);
   for(const end of [0,1]){
     const from=end*last,to=count+end*sides;
     if(name==='normal'){
       const normal=g.tangents[end*segments].clone().multiplyScalar(end?1:-1);
       for(let j=0;j<sides;j++)normal.toArray(buf,(to+j)*size);
     }else buf.set(attr.array.subarray(from*size,(from+sides)*size),to*size);
   }
   g.setAttribute(name,new T.BufferAttribute(buf,size));
 }
 const prev=g.index.array,out=new (count+2*sides>65535?Uint32Array:Uint16Array)(prev.length+6*(sides-2));
 out.set(prev);let k=prev.length;
 for(let j=1;j<sides-1;j++){
   out[k++]=count;out[k++]=count+j;out[k++]=count+j+1;
   out[k++]=count+sides;out[k++]=count+sides+j+1;out[k++]=count+sides+j;
 }
 g.setIndex(new T.BufferAttribute(out,1));return g;
}
const makePole = (() => {
  const T = THREE, V = (x,y,z) => new T.Vector3(x,y,z), up = V(0,1,0);
  const shapes = new Map(), surfaces = {};
  const reusable = (key,fn) => {
    if (!shapes.has(key)) shapes.set(key,fn());
    return shapes.get(key);
  };
  let seed = 120725;
  const rand = () => (seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  function paint(w,h,draw) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  function mat(key,color,roughness=.72,metalness=0,map=null) {
    const m=new T.MeshStandardMaterial({color,roughness,metalness,map});
    m.name='Linja / '+key;
    surfaces[key]=m;
    return m;
  }
  // Fine, irregular annual rings seen side-on. The map goes all the way up the pole.
  function grain(c,w,h,pale=false) {
    c.fillStyle=pale?'#aca18b':'#aa8961'; c.fillRect(0,0,w,h);
    const knots=[];
    for(let i=0;i<18;i++) knots.push([rand()*w,rand()*h,4+rand()*12]);
    for(let i=0;i<2000;i++){
      const start=rand()*w, y0=rand()*h-650, end=y0+40+rand()*900;
      c.beginPath();
      const wave=rand()*3,phase=rand()*6.28;
      for(let y=y0;y<end;y+=6){
        let x=start+Math.sin(y*.007+phase)*wave+Math.sin(y*.018+start*.003)*1.1;
        for(const [kx,ky,s] of knots){
          const dx=start-kx,dy=y-ky;
          if(Math.abs(dx)<s*3 && Math.abs(dy)<s*3)
            x+=Math.sign(dx)*s*.78*Math.exp(-.6*dx*dx/(s*s)-.5*dy*dy/(s*s));
        }
        c.lineTo(x,y);
      }
      c.lineWidth=.25+rand()**3*6;
      c.strokeStyle=(rand()<.52?'rgba(246,219,168,':'rgba(51,32,20,')+(.035+rand()*.32)+')';
      c.stroke();
    }
    for(const [x,y,r] of knots){
      for(let k=4;k>0;k--){
        c.beginPath();
        c.ellipse(x,y,r*.16*k,r*.2*k,-.2,0,Math.PI*2);
        c.lineWidth=1.2;c.strokeStyle='#49341d8a';c.stroke();
        if(k===1){ c.fillStyle='#59452f';c.fill(); }
      }
    }
    for(let i=0;i<75;i++){
      const x=rand()*w, y=rand()*h;
      c.beginPath(); c.moveTo(x,y); c.lineTo(x+2,y+40); c.lineTo(x+rand()*5,y+rand()*280);
      c.strokeStyle='#3c2b1e63'; c.lineWidth=.4+rand()*1.1;c.stroke();
    }
    if(!pale){
      const damp=c.createLinearGradient(0,h*.84,0,h);
      damp.addColorStop(0,'#2e281f00');damp.addColorStop(.83,'#2e281f55');damp.addColorStop(1,'#231d18d6');
      c.fillStyle=damp;c.fillRect(0,0,w,h);
    }
  }
  const woodMap=paint(384,2048,grain);
  const beamMap=paint(1024,160,(c,w,h)=>{
    c.translate(w,0);c.rotate(Math.PI/2);grain(c,h,w,true);
  });
  const steelMap=paint(256,256,(c,w,h)=>{
    c.fillStyle='#d5d8d8'; c.fillRect(0,0,w,h);
    for(let i=0;i<2400;i++){
      c.fillStyle=rand()<.5?'#73798214':'#fcfff823'; c.beginPath();
      const x=rand()*w,y=rand()*h;
      c.moveTo(x,y);c.lineTo(x+rand()*16,y+2);c.lineTo(x+rand()*8,y+rand()*12);c.fill();
    }
  });
  const wood=mat('mänty',0xfff8ed,.85,0,woodMap);
  const beam=mat('puuorsi',0xfffcf6,.87,0,beamMap);
  // Sun-bleached timber keeps the darker streaks and knots of the sawn wood.
  const greyTimber=tex=>paint(tex.image.width,tex.image.height,(c,w,h)=>{
    c.filter='grayscale(92%) contrast(126%) brightness(93%)';
    c.drawImage(tex.image,0,0);c.filter='none';
    const wash=c.createLinearGradient(0,0,w,h*.03);
    wash.addColorStop(0,'#55616924');wash.addColorStop(.31,'#ccd5d92c');
    wash.addColorStop(.61,'#393e421f');wash.addColorStop(.91,'#bfc4c82a');
    wash.addColorStop(1,'#55616924');c.fillStyle=wash;c.fillRect(0,0,w,h);
  });
  const agedWood=mat('kelottunut puu',0xfffef9,.94,0,greyTimber(woodMap));
  const agedBeam=mat('vanha puuorsi',0xf3eeeb,.89,0,greyTimber(beamMap));
  const steel=mat('sinkitys',0xc1c7ce,.52,.33,steelMap);
  const bright=mat('kirkas metalli',0xc0c6c7,.31,.38);
  const iron=mat('rauta',0x454947,.62,.35);
  const rust=mat('ruoste',0x854d34,.82,.16);
  const tar=mat('kaapeli',0x1d2121,.8);
  const ceramic=mat('posliini',0xfffae7,.23,.02);
  ceramic.side=T.DoubleSide;
  const bronze=mat('ruskea posliini',0x5c3628,.27,.03);
  // A pale bottle-green glass with dark rims and a pair of specular streaks.
  // Keeping the material opaque avoids depth sorting artefacts in long rows.
  const glass=mat('lasieristin',0xffffff,.16,.08,paint(128,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [t,col] of [[0,'#36665f'],[.11,'#bbe2d0'],[.21,'#719c92'],[.3,'#4b7f79'],
      [.36,'#80c6bc'],[.49,'#b3e4d6'],[.55,'#397e77'],[.68,'#214c46'],[.74,'#9ccfc8'],[.89,'#6ba69b'],[1,'#27514f']])g.addColorStop(t,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(const x of [18,75,105]){
      const shine=c.createLinearGradient(x-7,0,x+6,0);
      shine.addColorStop(0,'#d7f0ff00');shine.addColorStop(.4,'#dbffff5c');shine.addColorStop(1,'#d7f0ff00');
      c.fillStyle=shine;c.fillRect(x-7,0,13,h);
    }
  }));
  const glassEdge=mat('lasireuna',0x326b66,.15,.09);
  const green=mat('muuntaja',0x697975,.55,.23);
  const fin=mat('jäähdytin',0x8a9b91,.49,.25);
  const yellow=mat('suojus',0xf3bd36,.64);
  const concrete=mat('betoni',0xbab8ac,.98,0,steelMap);
  const red=mat('erotin',0xc64828,.53);
  const idPlate=mat('tunnus',0xffffff,.59,0,paint(256,128,c=>{
    c.fillStyle='#152a37';c.fillRect(0,0,256,128);
    c.strokeStyle='#ede9d7';c.lineWidth=4;c.strokeRect(6,6,244,116);
    c.fillStyle='#f1eddb'; c.textAlign='center'; c.font='bold 58px Arial';c.fillText('M 247',128,84);
  }));
  const unitBox=new T.BoxGeometry();
  const unitCylinder=(s=10)=>reusable('c'+s,()=>new T.CylinderGeometry(1,1,1,s));
  // Turned insulators. A raised lip casts a shadow into each undercut skirt.
  function pinShape(count) {
    return reusable('porcelain'+count,()=>{
      const profile=[new T.Vector2(0,0),new T.Vector2(.046,0)];
      const p=(r,y)=>profile.push(new T.Vector2(r,y));
      for(let i=0;i<count;i++){
        const y=i*.055,r=.089-i*.002;
        p(.045,y+.011); p(r-.009,y+.002); p(r,y+.006);p(r,y+.014);
        p(r-.011,y+.025);p(.051,y+.044);p(.044,y+.055);
      }
      const top=count*.055;
      p(.041,top+.018);p(.069,top+.029);p(.068,top+.045);
      p(.048,top+.059);p(.022,top+.062);p(0,top+.062);
      return new T.LatheGeometry(profile,20);
    });
  }
  function glassShape(count){
    return reusable('glass'+count,()=>{
      const profile=[new T.Vector2(0,0),new T.Vector2(.038,0)];
      const p=(r,y)=>profile.push(new T.Vector2(r,y));
      for(let i=0;i<count;i++){
        const y=i*.086,r=i===count-1?.115:.097;
        p(.042,y+.043);p(r-.012,y+.003);p(r-.006,y);
        p(r,y+.003);p(r,y+.014);p(r-.014,y+.020);
        p(.050,y+.066);p(.042,y+.086);
      }
      const y=count*.086;
      p(.04,y+.012);p(.054,y+.022);p(.051,y+.036);
      p(.041,y+.049);p(.025,y+.053);p(0,y+.054);
      return new T.LatheGeometry(profile,20);
    });
  }
  function build(n) {
    const root=new T.Group();
    root.name='Sähkölinja '+n.id;
    const hv=[], isSource=n.kind==='source', tx=n.kind==='tx', lvOnly=n.kind==='pole' && +n.v===.23;
    const high=+n.v===45, isSwitch=n.kind==='switch', pair=isSource || (tx?n.tx==='pair':!isSwitch&&n.pole==='pair');
    const plain=!tx&&!isSource&&!isSwitch, isConcrete=plain&&n.pole==='concrete', aFrame=plain&&n.pole==='a';
    const weathered=n.finish==='aged',finish=isConcrete?concrete:makeRealPole.woodSurface(n.finish);
    const glaze=n.ins==='glass'?glass:n.ins==='brown'?bronze:ceramic;
    const mods=n.mods||{},kit=n.arm==='kit'&&plain&&!pair&&!aFrame&&!lvOnly;
    const tall=(kit?(high?12.01:9.01):high?13.35:10.46)+(mods.rise||0);
    const armY=lvOnly?7.53+(mods.rise||0):tall, heads=high?5:3;
    const centers=pair?[-.99,.99]:[0];
    const layout=n.arm||'wood', sided=layout==='side' && !lvOnly, delta=layout==='delta' && !lvOnly;
    const hooked=layout==='hook' && plain&&!pair&&!lvOnly;
    const doubled=layout==='double'&&!lvOnly;
    const single20=plain&&!aFrame&&!pair&&!lvOnly&&!high;
    const suspension=layout==='suspension'&&plain&&pair&&high;
    const vertical=layout==='vertical'&&single20;
    const armZ=.186;
    const top=armY+(kit?.99:vertical?1.52:suspension?1.08:lvOnly?.38:delta?1.64:(!pair&&!sided?.36:.18));
    const legX=y=>aFrame?.115+Math.max(0,top-y)*.122:0;
    const footRadius=isConcrete?.211:.163, tip=isConcrete?.121:.103;
    const shaftRadius=y=>tip+(footRadius-tip)*(1-y/top);
    function mesh(geo,m,x=0,y=0,z=0){
      const o=new T.Mesh(geo,m);o.position.set(x,y,z);root.add(o);return o;
    }
    function box(m,x,y,z,w,h,d){
      const o=mesh(unitBox,m,x,y,z);o.scale.set(w,h,d);return o;
    }
    function cyl(m,x,y,z,r,h,s=10){
      const o=mesh(unitCylinder(s),m,x,y,z);o.scale.set(r,h,r);return o;
    }
    function link(m,a,b,r,flat=0){
      const dir=b.clone().sub(a), L=dir.length();
      if(L<.00001)return;
      const o=flat?box(m,0,0,0,r,L,flat):cyl(m,0,0,0,r,L,8);
      o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(up,dir.normalize());return o;
    }
    function cable(m,r,...path){
      const curve=new T.CatmullRomCurve3(path);
      return mesh(closedTube(curve,(path.length-1)*5,r,6),m);
    }
    function bolt(x,y,z,s=1,m=bright,dir=1){
      cyl(iron,x,y,z,.041*s,.007*s,12).rotation.x=Math.PI/2;
      cyl(m,x,y,z+.016*s*dir,.023*s,.029*s,6).rotation.x=Math.PI/2;
      cyl(iron,x,y,z+.034*s*dir,.012*s,.012*s,8).rotation.x=Math.PI/2;
    }
    function strap(x,y,w=.066){
      const r=shaftRadius(y)+.007;
      cyl(steel,x,y,0,r,w,16);
      box(iron,x,y,r,.088,w+.016,.019);
      bolt(x,y,r+.012,.69);
    }
    function pin(x,y,z,offset=.106,levels=heads,material=glaze,scale=1){
      const phase=hv.length%3;
      // The centre pin sits on the end grain. Keep it seated with or
      // without a pole cap, including the crown of the hook arrangement.
      const stud=(length,r,sides)=>{
        const pad=(!aFrame&&Math.abs(x)<.001&&Math.abs(z)<.001&&Math.abs(y-top)<.04)?Math.max(.007,y-top+.008):.007;
        cyl(iron,x,y+(length+.007-pad)/2,z,r,length+.007+pad,sides);
      };
      if(arguments.length<6){
        const ins=mods.pins?.[phase]||n.ins;
        material=ins==='brown'?bronze:ins==='glass'?glass:ceramic;
        offset+=mods.offsets?.[phase]||0;
        if(ins==='sdi'){
          if(!kit)stud(offset,.012,14);
          return makeRealPole.mountSDI(root,V(x,y+offset,z));
        }
        if(ins==='tp'){
          // Anchor the unmodified porcelain to the GLB stud, then put the
          // conductor in the waist of the ceramic profile, below the dome.
          const seat=y+offset+(kit?0:.093);
          if(!kit)stud(seat-y,.010,16);
          fitting(root,'tp',fitting.tp,x,seat,z);
          return V(x+(x<0?-.051:.051),seat+.03,z);
        }
      }
      const base=y+offset;
      if(!kit||arguments.length>=6)stud(offset,.012*scale,14);
      if(material===glass){
        const skirts=levels>3?3:2;
        mesh(glassShape(skirts),material,x,base,z).scale.setScalar(scale);
        return V(x,base+(skirts*.086+.054)*scale,z);
      }
      mesh(pinShape(levels),material,x,base,z).scale.setScalar(scale);
      return V(x,base+(levels*.055+.062)*scale,z);
    }
    function localGround(x,z) {
      if(typeof height!=='function')return 0;
      const c=Math.cos(n.yaw||0),s=Math.sin(n.yaw||0);
      return height(n.x+x*c+z*s,n.z+z*c-x*s)-height(n.x,n.z);
    }
    function guy(x,dir,level) {
      const dz=(lvOnly?4.7:high?7.1:5.9)*dir, ex=x*1.35;
      if(aFrame)x=(dir<0?-1:1)*legX(level);
      const foot=V(ex,localGround(ex,dz),dz), summit=V(x,level,.123*dir);
      const at=t=>foot.clone().lerp(summit,t);
      strap(x,level,.086);
      link(steel,foot,at(.048),.026);
      link(iron,at(.035),summit,.011);
      link(bright,at(.039),at(.066),.024);
      const finish=Math.min(.39,2.13/(level-foot.y));
      link(yellow,at(.067),at(finish),.035);
      for(const t of [.072,finish-.019])link(iron,at(t),at(t+.009),.036);
      link(bright,summit,at(.952),.018);
      // Narrow eye straps flank the darker stay insulator.
      const mid=.67,dt=.138/summit.distanceTo(foot),waist=V(.041,0,0);
      const egg=link(glaze===glass?glassEdge:ceramic,at(mid-dt*.72),at(mid+dt*.72),.061);
      egg.scale.x=egg.scale.z=.067;
      for(const d of [-1,1]){
        link(steel,at(mid+dt*d*.69),at(mid+dt*d),.043);
        const side=waist.clone().multiplyScalar(d);
        cable(iron,.008,at(mid-1.6*dt),at(mid-dt*.74).add(side),at(mid).addScaledVector(side,1.66),at(mid+dt*.74).add(side),at(mid+1.6*dt));
      }
    }
    function slopedShaft(dir) {
      const x=legX(0)*dir, end=V(dir*legX(top),top,0);
      const y=localGround(x,0)-.36;
      const start=V(dir*legX(y),y,0),delta=end.clone().sub(start);
      const geom=reusable('pw',()=>new T.CylinderGeometry(tip,footRadius,1,18));
      const pole=mesh(geom,finish,0,0,0);
      pole.position.lerpVectors(start,end,.5);pole.scale.y=delta.length();
      pole.quaternion.setFromUnitVectors(up,delta.normalize());pole.rotateY(((n.id||1)*1.23+dir)*.53);
      const cap=cyl(iron,end.x,end.y+.012,0,tip+.005,.022,16);
      cap.quaternion.setFromUnitVectors(up,delta);
      const a=dir*legX(1.61);
      box(yellow,a,1.61,shaftRadius(1.61),.065,.104,.013).rotation.z=dir*.119;
      bolt(a,1.63,shaftRadius(1.61)+.01,.22);
      bolt(dir*legX(2.07),2.07,shaftRadius(2.07),.32);
    }
    function aHead(){
      slopedShaft(-1);slopedShaft(1);
      for(const side of [-1,1]){
        box(iron,0,top-.172,side*.116,.555,.178,.028);
        for(const f of [-1,1])bolt(f*legX(top-.172),top-.172,side*.134,.95,bright,side);
      }
      box(steel,0,top+.033,0,.49,.052,.186);
      if(lvOnly||hooked)return;
      for(const side of [-1,1]){
        const y=armY-(sided?1.77:1.2);
        box(steel,0,y,side*.113,legX(y)*2+.2,.097,.027);
        for(const d of [-1,1])bolt(d*legX(y),y,side*.129,.93,bright,side);
        if(delta){
          box(iron,0,armY,side*.115,2*legX(armY)+.18,.187,.041);
          for(const d of [-1,1])bolt(d*legX(armY),armY,side*.15,.9,bright,side);
        }
      }
    }
    function hooks(){
      // Three pin sites: a crown and staggered forged hooks, with no crossarm.
      // The slight asymmetry keeps the silhouette readable from either side.
      const pitch=high?1.11:.79, lift=high?1.18:1;
      for(const side of [-1,0,1]){
        if(!side){
          const x=aFrame?.109:0;
          if(aFrame){
            box(iron,x,top+.097,.134,.05,.472,.054);
            bolt(x,top-.066,.16,.68);
            link(iron,V(x,top+.29,.134),V(x,top+.29,.038),.022);
          }
          const a=pin(x,top+(aFrame?.283:.022),aFrame?.04:0,aFrame?.079:.135);
          hv.push(a);
          continue;
        }
        const h=top-(side>0?1.66:2.41)*lift, x0=side*legX(h);
        const bend=side*(pitch+Math.abs(x0));
        const m=weathered?iron:steel;
        const path=[
          V(x0+side*.063,h,0),V(x0+side*.183,h+.014,0),
          V(x0+side*pitch*.376,h-.051,0),V(x0+side*pitch*.617,h-.329,0),
          V(bend-side*.102,h-.361,0),V(bend-side*.021,h-.28,0),V(bend,h-.167,0)];
        cable(m,.027,...path);
        link(iron,V(x0+side*.098,h,0),V(x0+side*.146,h,0),.043);
        const a=pin(bend,h-.19,0,.103);
        hv.push(a);
      }
    }
    // Narrow PAS head with a square tube balanced on top of the timber.
    function compactHead(){
      const y=top+.081;
      root.userData.armWidth=1.128;root.userData.armPitch=.45;
      box(steel,0,y,0,1.128,.104,.104);
      box(bright,0,y+.045,0,1.134,.014,.112);
      for(const d of [-1,1]){
        box(iron,d*.565,y,0,.006,.075,.075);
        box(steel,0,y-.208,d*.117,.091,.491,.016);
        box(iron,0,y-.016,d*.083,.069,.081,.072);
        for(const h of [.164,.39])bolt(0,y-h,d*.127,.83,bright,d);
        link(steel,V(d*.057,y-.446,.124),V(d*.385,y-.003,.066),.039,.014);
        bolt(d*.386,y,.078,.57);
      }
      for(const x of [-.45,0,.45]){
        const a=pin(x,y+.051,0,.081);
        hv.push(a);
      }
    }
    function shaft(x) {
      if(mods.wood&&!isConcrete){
        fitting(root,mods.wood,fitting.timber(mods.wood),x).scale.y=top/10;
        if(mods.cap!==false)fitting(root,'cap',tar,x,top-10);
        return;
      }
      const base=localGround(x,0)-.36, key='p'+(isConcrete?'c':'w');
      const geo=reusable(key,()=>new T.CylinderGeometry(tip,footRadius,1,18));
      const pole=mesh(geo,finish,x,(top+base)/2,0);
      pole.scale.y=top-base;pole.rotation.y=(n.id*.91+x*2)||0;
      if(mods.cap!==false)cyl(iron,x,top+.011,0,tip+.007,.026,16);
      if(isConcrete){
        cyl(concrete,x,base+.63,0,.235,1.31,16);
        for(let i=0;i<5;i++)cyl(steel,x,base+.33+i*.16,0,.238,.012,16);
      }else{
        const nail=cyl(bright,x,2.1,shaftRadius(2.1),.027,.007,12);nail.rotation.x=Math.PI/2;
        const mark=box(yellow,x,1.61,shaftRadius(1.61)-.001,.062,.105,.012);
        mark.rotation.z=.039;
        bolt(x,1.647,mark.position.z+.007,.22);
      }
    }
    function crossarm() {
      const pitch=(mods.spacing||0)+(tx&&pair&&!sided&&!delta&&!doubled?(high?1.52:1.015):high?2.16:pair?1.88:layout==='steel'?1.1:1.67);
      root.userData.armPitch=pitch;
      const xs=sided?[.46,.46+pitch,.46+pitch*2]:[-pitch,0,pitch];
      const left=sided?(pair?-1.24:-.25):xs[0]-.178, right=xs[2]+.178;
      const w=right-left, mid=(right+left)*.5;
      root.userData.armWidth=w;
      const y=armY,z=doubled?.265:armZ;
      const timber=layout==='wood';
      const bar=(Y,L,W,Z=z)=>{
        if(timber)box(weathered?agedBeam:beam,L,Y,Z,W,.178,.114);
        else{
          box(steel,L,Y,Z,W,.119,.087);
          box(bright,L,Y+.064,Z,W+.01,.014,.132);
          box(iron,L,Y-.063,Z,W,.013,.105);
          for(const d of [-1,1])box(iron,L+d*W/2,Y,Z,.006,.094,.069);
        }
      };
      bar(y,mid,w);
      if(doubled){
        bar(y,mid,w,-z);
        for(const x of centers){
          box(steel,x,y,0,.126,.118,z*2+.05);
          for(const side of [-1,1]){
            const endX=x+side*(pair?.586:pitch*.66);
            link(steel,V(x+side*.046,y-1.19,-.135),V(endX,y,-z-.056),.06,.018);
            bolt(endX,y,-z-.068,.95,bright,-1);
          }
        }
        for(const x of xs)box(steel,x,y-.044,0,.086,.055,.553);
      }
      if(pair&&delta)bar(y+1.398,0,2.37);
      // Vertical galvanized strip, through bolt and steel diagonal flat bars.
      for(const x of centers){
        const low=y-(sided?1.77:1.20), hw=doubled?.314:timber?.23:.216;
        const bracket=timber?rust:steel;
        box(bracket,x,y,hw,.114,.29,.016);
        box(iron,x,y,-.111,.087,.24,.016);
        for(const d of [-1,1]){
          bolt(x,y+.051*d,hw+.01,.86);
          bolt(x,y+.051*d,-.121,.8,steel,-1);
        }
        const frameOnly=tx&&pair&&!sided&&!delta&&!doubled;
        if(!aFrame&&!frameOnly)strap(x,low,.114);
        for(const d of (frameOnly?[]:sided?[1]:[-1,1])){
          const endX=sided?(x<0?.29:right-.7):(pair?x+d*.62:d*pitch*.49);
          const foot=V(x+d*.027,low,.137), end=V(endX,y,hw+.015);
          link(bracket,foot,end,sided?.073:.052,.016);
          bolt(end.x,end.y,end.z+.008,.89);
        }
        if(sided && x>=0){
          link(steel,V(x-.03,low,-.111),V(right-.72,y,.112),.074,.016);
          link(steel,V(x+1.18,y-.03,.149),V(x+.065,low+.85,.13),.049,.017);
        }
        if(pair&&delta)link(steel,V(x*.65,y+1.398,z),V(x,y+.39,z),.052,.017);
      }
      if(pair&&!tx){
        const crossY=y-2.24;
        box(steel,0,crossY,-.174,2.51,.118,.111);
        for(const s of [-1,1]){
          link(iron,V(s*.99,crossY,-.225),V(-s*.99,y,-.115),.052,.014);
          bolt(s*.99,crossY,-.232,.92,bright,-1);
        }
      }
      xs.forEach((x,i)=>{
        const perched=i===1&&!pair&&!sided&&delta;
        const supportingY=perched?top+.024:(y+(pair&&delta&&i===1?1.398:0)+(timber?.089:.071));
        if(!perched){
          const side=timber?rust:steel;
          box(side,x,supportingY-.101,z+.003,.088,.212,timber?.126:.148);
          bolt(x,supportingY-.109,z+.083,.72);
          cyl(iron,x,supportingY-.238,z,.024,.067,8);
        }
        if(doubled){
          if(perched)box(steel,x,supportingY,0,.102,.069,z*2+.124);
          const a=pin(x,supportingY,z,perched?.099:.122);
          const b=pin(x,supportingY,-z,perched?.099:.122);
          link(iron,a,b,.012);
          hv.push(a.clone().lerp(b,.5));
        }else{
          const origin=pin(x,supportingY,perched?0:z,perched?.074:.122);
          hv.push(origin);
        }
      });
    }
    // Both the tension sets and the portal use the same cap-and-pin units.
    // The local spindle runs from the steel clevis to the conductor clamp.
    function stringSet(origin,axis,count,phase) {
      const direction=axis.clone().normalize(),down=direction.y<-.9;
      const rotation=new T.Quaternion().setFromUnitVectors(up,direction);
      const point=t=>origin.clone().addScaledVector(direction,t);
      const lateral=V(0,0,1).applyQuaternion(rotation);
      if(mods.sdiChains?.[phase]){
        return makeRealPole.mountSDI(root,origin,rotation);
      }
      if(mods.strings?.[phase]??mods.chain){
        const body=new T.Group();root.add(body);body.position.copy(origin);
        body.quaternion.setFromUnitVectors(V(0,-1,0),direction);
        const units=mods.counts?.[phase]||mods.discs||(high?3:2);
        fitting(body,'ring',bright);
        for(let i=0;i<units;i++){
          fitting(body,'disc',fitting.glass,0,-.105*i);
          fitting(body,'metal',steel,0,-.105*i);
        }
        fitting(body,'bottom',bright,0,-.105*(units-2));
        return point(.3131+.105*(units-2));
      }
      const pitch=high?.164:.151, end=.105+count*pitch;
      const shed=reusable('disc-unit',()=>{
        const path=[[.028,0],[.045,.009],[.055,.042],[.087,.058],
          [.109,.063],[.114,.073],[.114,.082],[.105,.087],[.099,.075],
          [.084,.07],[.082,.091],[.076,.091],[.074,.067],[.052,.057],
          [.048,.105],[.031,.109],[.023,.059],[.023,0],[.028,0]];
        return new T.LatheGeometry(path.map(([r,y])=>new T.Vector2(r,y)),16);
      });
      link(iron,point(-.018),point(.061),.035);
      for(const s of [-1,1]){
        const offset=lateral.clone().multiplyScalar(.039*s);
        link(steel,point(.028).add(offset),point(.091).add(offset),.017);
      }
      link(bright,point(.044).addScaledVector(lateral,-.061),point(.044).addScaledVector(lateral,.061),.018);
      link(iron,point(.079),point(end+.032),.019);
      for(let i=0;i<count;i++){
        const t=.105+i*pitch,p=point(t);
        const part=mesh(shed,glaze,p.x,p.y,p.z);
        part.quaternion.copy(rotation);
        part.scale.setScalar(high?1.13:1);
        link(steel,point(t-.027),point(t+.027),.052);
        link(bright,point(t-.009),point(t+.005),.054);
        link(iron,point(t+.116),point(t+.128),.029);
      }
      link(steel,point(end),point(end+.083),.035);
      const grip=point(end+.121);
      const tangent=down?V(0,0,1):direction;
      const jaw=t=>grip.clone().addScaledVector(tangent,t);
      link(iron,jaw(-.117),jaw(.132),.028);
      link(steel,jaw(-.086),jaw(.078),.035);
      for(const t of [-.046,.048]){
        const p=jaw(t);
        cyl(iron,p.x,p.y+.027,p.z,.019,.043,6);
      }
      if(down)link(steel,point(end+.067),grip,.022);
      return grip;
    }

    // Short, separately braced cantilevers, one above the other.
    function verticalHead(){
      for(let i=0;i<3;i++){
        const y=armY+(i-1)*1.31,x=.91+i*.073,r=shaftRadius(y);
        strap(0,y+.031,.108);
        strap(0,y-.559,.083);
        box(iron,r+.014,y-.255,0,.038,.738,.146);
        box(steel,x*.5+.09,y,0,x-.045,.086,.102);
        box(bright,x*.5+.09,y+.051,0,x-.03,.016,.136);
        box(iron,x+.067,y,0,.009,.063,.078);
        for(const d of [-1,1]){
          const z=d*.058;
          link(steel,V(r+.02,y-.559,z),V(x-.105,y,z),.045,.013);
          box(iron,r+.065,y-.557,z,.111,.098,.018);
          bolt(r+.07,y-.552,d*.07,.76,bright,d);
          bolt(x-.104,y,d*.072,.73,bright,d);
          bolt(r+.109,y,d*.067,.76,bright,d);
        }
        cyl(iron,x,y-.066,0,.028,.072,6);
        const v=pin(x,y+.059,0,.109);
        hv.push(v);
      }
    }

    // Twin steel channels. Each side can carry a separate span; the longer
    // jumper loops remain visible even with just one incoming line.
    function strainHead(){
      const y=armY,z=.234;
      root.userData.armWidth=3.376;
      const rear=root.userData.backHV=[];
      // The centre jumper is supported separately, independent of L1 settings.
      const centre=pin(0,top+.025,0,.104,heads,glaze);
      for(const s of [-1,1]){
        box(steel,0,y,s*z,3.376,.138,.093);
        for(const v of [-1,1])box(v>0?bright:iron,0,y+v*.071,s*z,3.39,.015,.15);
        box(iron,0,y,s*.161,.224,.165,.124);
        box(steel,0,y,s*.295,.165,.26,.027);
        for(const v of [-1,1])bolt(0,y+.07*v,s*.31,.89,bright,s);
        for(const d of [-1,1]){
          link(steel,V(.026*d,y-1.11,s*.111),V(d*.945,y,s*.296),.057,.022);
          bolt(d*.945,y,s*.313,.89,bright,s);
        }
      }
      strap(0,y-1.11,.107);
      for(const i of [-1,0,1]){
        const x=i*1.478;
        if(i)box(steel,x,y,0,.109,.081,z*2);
        const ends=[];
        for(const s of [-1,1]){
          const h=y+(i?0:.144);
          box(iron,x,h,s*.322,.109,.111,.105);
          box(steel,x,h,s*.295,.226,.196,.022);
          for(const d of [-1,1])bolt(x+d*.076,h,s*.309,.57,bright,s);
          const a=stringSet(V(x,h,.364*s),V(0,-.071,s),3,i+1);
          (s<0?rear:hv).push(a);ends.push(a);
        }
        const [left,right]=ends;
        if(!i){
          const shoulder=centre.y+.052;
          cable(iron,.015,left,V(0,y+.294,-.88),V(0,shoulder,-.379),centre,
            V(0,shoulder,.379),V(0,y+.294,.88),right);
        }else{
          cable(iron,.015,left,V(x+i*.151,y-.429,-.761),
            V(x+i*.209,y-.684,0),V(x+i*.151,y-.429,.761),right);
        }
      }
    }

    // A perpendicular take-off under three through conductors. The lower
    // terminations have their own attachment points for the branch wires.
    function branchHead(){
      crossarm();
      const y=armY-1.69, zSlots=[-1.384,.368,1.533];
      const branch=root.userData.branchHV=[];
      box(steel,.192,y,0,.111,.142,3.504);
      for(const d of [-1,1]){
        box(d===1?bright:iron,.192,y+.074*d,0,.155,.014,3.525);
        box(iron,.193,y,1.748*d,.084,.103,.015);
        link(steel,V(.1,y-.95,.026*d),V(.204,y,.986*d),.026);
        link(bright,V(.112,y,d*.985),V(.284,y,d*.985),.023);
      }
      strap(0,y-.95,.108);strap(0,y,.126);
      box(iron,.141,y,0,.091,.145,.254);
      for(let i=0;i<3;i++){
        const z=zSlots[i], start=hv[i];
        box(iron,.254,y,z,.063,.219,.182);
        for(const s of [-1,1])link(steel,V(.158,y,z+.065*s),V(.302,y,z+.065*s),.018);
        const end=stringSet(V(.285,y,z),V(1,-.068,0),3,i);
        branch.push(end);
        const tap=start.clone().add(V(0,0,.215*Math.sign(z)));
        link(bright,start,tap,.014);
        box(iron,tap.x,tap.y,tap.z,.055,.059,.126);
        box(steel,tap.x,tap.y+.021,tap.z,.081,.023,.097);
        const elbow=V(end.x+.111,end.y+.218,z);
        if(i===0){
          cable(iron,.014,tap,V(-1.672,armY-.038,-.419),
            V(-1.05,y+.764,-1.041),V(.211,y+.598,-1.411),elbow,end);
        }else if(i===1){
          cable(iron,.014,tap,V(.459,start.y-.209,.45),V(.789,armY-.386,.484),
            V(1.002,y+.613,.387),elbow,end);
        }else{
          cable(iron,.014,tap,V(1.704,armY+.043,.667),
            V(1.404,y+.714,1.336),elbow,end);
        }
      }
    }

    function suspendedPortal(){
      const y=armY+.855;
      root.userData.armWidth=6.664;
      // Built-up channel, paired gusset plates and full-width diagonal ties.
      for(const d of [-1,1]){
        const z=.172*d;
        box(steel,0,y,z,6.664,.179,.104);
        for(const s of [-1,1])box(s===1?bright:iron,0,y+.091*s,z,6.68,.022,.15);
        for(const x of centers){
          box(iron,x,y,z*1.35,.174,.329,.024);
          box(steel,x,y-1.137,z,.104,2.214,.032);
          link(steel,V(x,y-1.528,z),V(x*2.744,y,z),.078,.027);
          link(iron,V(x,y-.07,z),V(-x,y-2.214,z),.061,.026);
          for(const k of [.075,-.075,-1.528,-2.214])bolt(x,y+k,k>-.1?d*.251:d*.205,1,bright,d);
          bolt(x*2.744,y,d*.249,.921,bright,d);
        }
      }
      for(const x of centers){
        strap(x,y-1.528,.121);
        strap(x,y-2.214,.101);
      }
      for(const x of [-3.046,0,3.046]){
        box(iron,x,y-.059,0,.105,.069,.397);
        box(steel,x,y-.122,0,.186,.078,.469);
        for(const s of [-1,1])bolt(x,y,.247*s,.791,bright,s);
        const a=stringSet(V(x,y-.149,0),V(0,-1,0),4,hv.length);
        hv.push(a);
      }
    }
    function LV(x,y,wallZ=0,wall=false) {
      const rack=root.userData.rack=[];
      for(let j=0;j<3;j++){
        const dy=y-.49*j,dx=aFrame?legX(dy):x;
        rack.push(j<(n.runs||0)?hookLV(dx,dy,wallZ,wall):V(dx+.365,dy-.115,(wall?wallZ:shaftRadius(dy))+.056));
      }
      return rack[0];
    }
    function hookLV(x,y,wallZ=0,wall=false){
      const z=wall?wallZ:shaftRadius(y);
      if(!wall)strap(x,y,.111);
      const s=V(x+.365,y-.115,z+.056);
      box(steel,x+.012,y,z+.03,.143,.206,.038);
      for(const dy of [-.067,.067])bolt(x,y+dy,z+.051,.61);
      link(steel,V(x+.03,y,z+.048),V(s.x,y,z+.048),.032);
      link(iron,V(x+.051,y-.128,z+.046),V(s.x-.028,y,z+.044),.015);
      link(bright,V(s.x,y,z+.046),s,.019);
      box(tar,s.x,s.y,s.z,.087,.115,.22);
      for(const d of [-1,1]){
        box(steel,s.x,s.y+.012,s.z+d*.073,.094,.121,.023);
        box(iron,s.x+.047,s.y+.018,s.z+d*.073,.016,.046,.048);
      }
      return s;
    }
    // A compact three-way disconnector on a stand-off frame. The moving
    // blades, insulated rods and drive arm share the same open/closed state.
    function singleSwitch(){
      const y=armY-1.985,z=.572,opened=n.open===true;
      const pivotZ=z+.265, rearZ=z-.24;
      for(const rail of [rearZ,pivotZ]){
        box(iron,0,y,rail,2.482,.143,.11);
        box(steel,0,y+.068,rail,2.497,.024,.149);
        box(steel,0,y-.073,rail,2.497,.016,.149);
      }
      for(const x of [-1.103,.0,1.103])box(steel,x,y-.102,z,.092,.084,.646);
      strap(0,y,.098);strap(0,y-.77,.093);
      box(iron,0,y,.468,.138,.186,.828);
      for(const d of [-1,1]){
        link(steel,V(d*.043,y-.77,.116),V(d*.916,y-.062,pivotZ),.055,.027);
        bolt(d*.916,y,pivotZ+.075);
      }
      link(steel,V(-1.15,y-.24,z),V(1.15,y-.24,z),.029);
      for(let i=0;i<3;i++){
        const x=(i-1)*.924,head=hv[i];
        const heel=pin(x,y+.08,pivotZ,.024,5,bronze,.93);
        const seat=pin(x,y+.08,rearZ,.024,5,bronze,.93);
        const tip=opened?heel.clone().add(V(0,.499,-.142)):seat;
        for(const p of [heel,seat]){
          box(iron,x,p.y,p.z,.12,.105,.093);
          link(bright,p.clone().add(V(-.078,0,0)),p.clone().add(V(.078,0,0)),.019);
        }
        for(const dir of [-1,1]){
          const off=V(dir*.041,.031,0);
          link(bright,heel.clone().add(off),tip.clone().add(off),.028,.018);
        }
        link(red,tip,tip.clone().lerp(heel,.19),.046);
        link(steel,V(x+.079,y-.255,z),heel.clone().add(V(.079,0,0)),.018);
        const spread=i===1?.26:(i-1)*.19;
        cable(iron,.015,head,head.clone().add(V(spread,-.067,.42)),V(x+spread,y+.85,1.085),heel);
        cable(iron,.016,seat,V(x+spread,y+.38,-.16),V(x+spread,y-.24,-.285),V(x,y-.399,z-.175));
        link(iron,V(x,y-.403,z-.176),V(x,y-.086,z-.176),.039);
      }
      const bar=opened?.237:.041;
      link(iron,V(.111,y-.24,z),V(.214,y-.24-bar,.275),.038);
      link(steel,V(.214,y-.24-bar,.275),V(.214,1.4-bar,.275),.019);
      for(let k=0;k<4;k++){
        const hh=2.09+k*1.52;
        strap(0,hh,.053);
        link(iron,V(.041,hh,.079),V(.213,hh,.275),.032);
      }
      box(iron,.084,1.52,.184,.396,.443,.134);
      box(steel,.084,1.52,.255,.368,.414,.027);
      box(opened?green:red,.068,1.60,.278,.119,.066,.029);
      link(iron,V(.214,1.4-bar,.275),V(.10,1.49,.33),.049);
      link(tar,V(.10,1.49,.33),V(-.125,1.62-bar,.329),.024);
      link(iron,V(-.126,-.17,-.081),V(-.126,y-.735,-.081),.012);
    }
    function switchgear() {
      const y=armY-1.79,z=.51;
      box(steel,0,y,z,4.27,.138,.139);
      for(const x of centers){
        box(steel,x,y,.196,.083,.15,.754);
        link(iron,V(x,y-.82,.115),V(x,y,z),.034);
        strap(x,y-.82,.092);
      }
      for(let i=0;i<3;i++){
        const x=(i-1)*1.32,top=hv[i];
        const a=pin(x-.22,y+.07,z,.032,5,bronze,.93);
        const b=pin(x+.22,y+.07,z,.032,5,bronze,.93);
        for(const p of [a,b])box(iron,p.x,p.y+.03,z,.103,.08,.102);
        link(bright,a,b,.027);box(red,x,b.y,z,.166,.074,.061);
        cable(tar,.018,top,top.clone().add(V(0,-.25,.43)),V(a.x-.22,a.y+.56,z+.22),a);
        cable(tar,.017,b,V(x+.34,y+.28,z+.21),V(x+.34,y-.39,z+.32),V(x,y-.788,z));
        box(steel,x,y-.784,z,.126,.118,.11);
        link(iron,V(x,y-.784,z),V(x,y-.784,.121),.025);
        cable(tar,.029,V(x,y-.773,z),V(x,y-1.43,z),V((i-1)*.067-.99,y-2.1,.198),V((i-1)*.067-.99,3.8,.198));
      }
      box(iron,0,y-.785,.174,3.33,.142,.085);
      box(steel,-.99,1.82,.192,.327,4.07,.167);
      for(let i=0;i<5;i++)box(iron,-.99,.53+i*.78,.199,.339,.055,.17);
      link(steel,V(.99,y-.82,.24),V(.99,1.7,.24),.029);
      for(let k=0;k<4;k++)box(iron,.99,2.09+k*1.72,.181,.089,.056,.16);
      box(green,.99,1.71,.199,.314,.55,.171);
      box(bright,.99,1.68,.301,.104,.351,.084);
      box(red,.99,1.86,.345,.115,.11,.041);
    }
    function transformer(lv) {
      const mult=pair?1.19:1;
      const y=armY-(pair?4.13:4.39),z=pair?.084:.696;
      const w=1.054*mult,h=1.22*mult,d=.749*mult;
      const base=y-h/2, lid=y+h/2;
      for(const x of centers){
        strap(x,base-.077,.135);
        strap(x,base-1.159,.115);
        const edge=z+d*.553;
        link(steel,V(x,base-1.15,.087),V(x,base-.049,edge),.079,.077);
        box(steel,x,base-.085,(edge-.23)/2,.115,.142,edge+.23);
      }
      for(const s of [-1,1]){
        box(steel,0,base-.079,z+s*d*.43,pair?2.36:w+.13,.158,.095);
        box(iron,0,base-.026,z+s*d*.43,pair?2.37:w+.15,.037,.134);
        for(const x of centers)bolt(x,base-.098,z+s*d*.43+s*.052,.97,bright,s);
      }
      // Folded radiator plates around the main olive-grey tank.
      box(green,0,y,z,w,h,d);
      box(iron,0,base+.051,z,w+.077,.098,d+.079);
      box(iron,0,lid-.013,z,w+.113,.057,d+.114);
      box(fin,0,lid+.026,z,w+.141,.049,d+.139);
      if(pair){
        // The tall rectangular two-pole gantry has steel channel rails
        // both above and below the ribbed tank.
        box(iron,0,lid+.055,-.206,2.38,.158,.096);
        box(steel,0,lid+.141,-.206,2.395,.018,.137);
        for(const sx of centers){
          strap(sx,lid+.043,.094);
          box(iron,sx,lid+.053,-.122,.094,.133,.178);
          bolt(sx,lid+.063,-.265,.89,bright,-1);
          link(iron,V(sx,lid+.041,.113),V(sx*.64,lid+.076,z+.31),.045,.032);
          link(steel,V(sx,lid+.045,-.126),V(sx*.59,lid+.052,z-.275),.038,.052);
          box(yellow,sx,base+.075,.143,.175,.057,.024);
        }
      }else{
        // A separate cylindrical conservator beside the tank, with dished rims.
        const X=w*.5+.334,Y=lid+.113,Z=z-.071;
        const drum=(m,offset,r,len)=>{
          const a=cyl(m,X,Y,Z+offset,r,len,20);
          a.rotation.x=Math.PI/2;return a;
        };
        drum(green,0,.189,.671);
        for(const dir of [-1,1]){
          drum(iron,dir*.319,.201,.026);
          drum(fin,dir*.338,.178,.017);
          drum(green,dir*.348,.158,.012);
          drum(bright,dir*.355,.029,.017);
          drum(steel,dir*.186,.193,.026);
          link(iron,V(w*.38,lid-.019,Z+dir*.19),V(X,Y-.126,Z+dir*.19),.043,.038);
          link(iron,V(w*.5,y+.161,Z+dir*.19),V(X,Y-.129,Z+dir*.19),.034,.029);
        }
        cable(iron,.027,V(X,Y-.165,Z),V(X-.052,Y-.379,Z),V(w*.474,y+.307,Z));
        cyl(iron,X,Y+.202,Z-.092,.042,.063,10);
        cyl(steel,X,Y+.238,Z-.092,.056,.017,10);
      }
      for(const dir of [-1,1]){
        for(let i=0;i<15;i++){
          if(dir>0&&i>4&&i<10)continue;
          box(fin,(i-7)*w/15.5,y,z+dir*(d/2+.065),.026,h-.245,.151);
        }
        for(let i=0;i<10;i++)
          box(fin,dir*(w/2+.061),y,z+(i-4.5)*d/11,.158,h-.245,.031);
        for(let i=-3;i<=3;i++)
          cyl(bright,i*w*.15,lid+.06,z+dir*(d/2+.027),.019,.022,6);
        for(let i=-2;i<=2;i++)
          cyl(bright,dir*(w/2+.033),lid+.06,z+i*d*.194,.019,.022,6);
        const eye=mesh(reusable('eye',()=>new T.TorusGeometry(.053,.014,7,12)),iron,dir*w*.44,lid+.104,z);
        eye.rotation.y=Math.PI/2;
      }
      box(iron,0,y+.021,z+d/2+.01,.314,.466,.016);
      box(bright,0,y+.15,z+d/2+.025,.274,.149,.015);
      for(let j=0;j<4;j++)box(iron,0,y+.184-j*.021,z+d/2+.036,.211,.008,.006);
      box(bright,0,y-.082,z+d/2+.025,.261,.186,.015);
      for(let j=0;j<5;j++)box(iron,0,y-.019-j*.029,z+d/2+.036,.219,.009,.006);
      // The fuse rack is supported on two projecting metal channels.
      const rackY=armY-(pair?1.762:1.9), rackZ=pair?.297:.54;
      const rackWidth=pair?2.45:2.99;
      box(iron,0,rackY,rackZ,rackWidth,.117,.127);
      for(const dir of [-1,1]){
        box(steel,0,rackY+dir*.066,rackZ,rackWidth+.026,.019,.164);
        box(iron,dir*rackWidth*.5,rackY,rackZ,.014,.082,.104);
        if(!pair){
          link(steel,V(dir*.032,rackY-.766,.104),V(dir*.994,rackY,rackZ+.081),.054,.02);
          bolt(dir*.994,rackY,rackZ+.103);
        }
      }
      if(pair){
        box(iron,0,rackY-.041,-.177,2.447,.127,.106);
        for(const dx of [-.683,0,.683]){
          box(steel,dx,rackY-.027,.061,.084,.085,.621);
          bolt(dx,rackY,rackZ+.077,.77);
        }
      }
      for(const x of centers){
        box(steel,x,rackY,rackZ/2,.132,.11,rackZ);
        link(steel,V(x,rackY-.714,.091),V(x,rackY,rackZ),.055,.046);
        strap(x,rackY-.714,.065);
      }
      hv.forEach((head,i)=>{
        const dx=i-1, x=dx*(pair?.676:1.074);
        const bushing=pin(dx*w*.29,lid+.051,z+d*.222,.052,5,bronze,.924);
        const post=pin(x,rackY+.064,rackZ,.038,5,pair?bronze:ceramic,1.027);
        const lower=V(x,rackY-.409,rackZ+.232),upper=V(x,post.y+.027,rackZ+.212);
        link(steel,post,upper,.031);
        link(pair?bronze:green,upper,lower,.046);
        link(steel,V(x,rackY,rackZ),lower,.032);
        for(const k of [.05,.92])link(bright,upper.clone().lerp(lower,k),upper.clone().lerp(lower,k+.065),.055);
        box(iron,x,post.y+.029,rackZ,.119,.078,.147);
        for(let k=0;k<4;k++){
          cyl(pair?bronze:iron,x,rackY-.146-k*.054,rackZ+.221,.084,.029,12);
        }
        const loop=(dx===0?.261:.234*dx);
        const lip=head.clone().add(V(0,-.015,.082));
        link(bright,head,lip,.021);
        cable(iron,.014,lip,lip.clone().add(V(loop*.68,-.042,.239)),
          V(head.x+loop,head.y-.446,rackZ+.177),V(x+loop*.71,post.y+.374,rackZ+.074),post);
        cable(tar,.018,lower,V(x,rackY-.598,lower.z-.057),
          V(x*.707,rackY-.719,lower.z-.074),
          V(bushing.x+dx*.078,bushing.y+.176,bushing.z+.055),bushing);
        link(bright,bushing,bushing.clone().add(V(dx*.037,.091,.022)),.022);
      });
      for(let i=0;i<4;i++){
        const p=pin((i-1.5)*.212,lid+.055,z-d*.244,.025,2,ceramic,.773);
        const shoulder=V(w*.62+i*.036,lid+.223+.069*i,z-d*.51);
        if(n.runs)cable(tar,.023,p,V(p.x+.049,lid+.341+i*.041,p.z),shoulder,
          V(w*.654+i*.027,lv.y+.36,lv.z-.16-i*.012),lv);
      }
      const cx=centers[0];
      link(iron,V(cx-.1,localGround(cx,0)-.16,-.092),V(cx-.09,base,-.092),.012);
      box(green,cx,1.39,.287,.659,1.016,.303);
      box(iron,cx,1.396,.442,.608,.962,.026);
      box(fin,cx,1.396,.464,.579,.936,.022);
      box(green,cx,1.939,.288,.702,.046,.342);
      box(iron,cx+.214,1.35,.485,.044,.155,.037);
      box(idPlate,cx,1.076,.488,.313,.152,.014);
      for(let k=0;k<4;k++)box(iron,cx,1.267-k*.026,.484,.293,.012,.011);
      link(iron,V(cx-.085,.96,.251),V(cx-.085,-.231,.251),.066);
      link(iron,V(cx+.085,.96,.251),V(cx+.085,-.231,.251),.066);
    }
    function tower(){
      const brick=surfaces.tiili||mat('tiili',0xffffff,.91,0,paint(768,1536,(c,w,h)=>{
        c.fillStyle='#a69784';c.fillRect(0,0,w,h);
        const courses=84, width=w/12, rh=h/courses;
        for(let row=0;row<courses;row++)for(let col=-1;col<12;col++){
          const x=(col+(row%2)*.5)*width,y=rh*row;
          const v=rand()*22-8;
          c.fillStyle='rgb('+(148+v)+','+(77+v)+','+(54+v)+')';
          c.fillRect(x+1.15,y+1.07,width-2.28,rh-2.19);
          c.fillStyle='#583b3081';c.fillRect(x+1,y+rh-2.3,width-2,1.5);
        }
        for(let i=0;i<19000;i++){
          c.fillStyle=rand()<.5?'#51342721':'#f6d5aa19';
          c.fillRect(rand()*w,rand()*h,rand()*4,rand()*4);
        }
      }));
      const blackTin=surfaces.katto||mat('katto',0x444b4c,.55,.31);
      const wall=1.79, roofH=8.21;
      box(concrete,0,-.116,0,3.737,1.448,3.737);
      box(iron,0,.603,0,3.644,.087,3.644);
      box(brick,0,(roofH+.62)/2,0,2*wall,roofH-.62,2*wall);
      for(const dir of [-1,1]){
        // Pilasters, sills, brackets and weathered projecting eaves.
        for(const end of [-1,1]){
          box(iron,dir*1.719,roofH-.072,end*1.767,.089,.147,.289);
          box(steel,dir*1.74,roofH-.276,end*1.634,.237,.251,.089);
        }
      }
      box(concrete,0,roofH-.165,0,3.673,.129,3.673);
      box(iron,0,roofH,0,4.163,.169,4.163);
      const rise=1.03,r=2.118, apex=roofH+.062+rise;
      const roof=mesh(reusable('katto',()=>new T.ConeGeometry(r*Math.SQRT2,rise,4)),blackTin,0,apex-rise*.5,0);
      roof.rotation.y=Math.PI/4;
      for(const s of [-1,1]){
        for(let i=-3;i<=3;i++){
          link(iron,V(i*r/3,apex-rise,s*r),V(0,apex+.014,0),.014);
          link(iron,V(s*r,apex-rise,i*r/3),V(0,apex+.014,0),.014);
        }
        for(const a of [-1,1]){
          link(steel,V(a*.967,roofH-1.344,s*(wall+.122)),V(a*.967,apex+.44,s*(wall+.122)),.061);
          for(let k=0;k<2;k++)box(iron,a*.967,roofH-1.201+k*.71,s*(wall+.077),.232,.105,.284);
        }
        box(steel,0,apex+.39,s*(wall+.122),2.402,.115,.129);
      }
      box(steel,0,apex+.458,0,3.774,.14,.149);
      for(const x of [-.967,.967])box(steel,x,apex+.39,0,.135,.117,4.013);
      for(const x of [-1.635,0,1.635]){
        const a=pin(x,apex+.526,0,.116,heads);
        hv.push(a);
        const b=pin(x*.673,apex+.45,wall+.122,.079,4,bronze);
        cable(iron,.016,a,V(x,a.y-.112,.529),V(b.x,b.y-.192,wall-.423),b);
      }
      function vent(x,y,z,rotate=false){
        const sz=(m,w,h,d,dy,dz)=>{
          if(rotate)box(m,x+dz,y+dy,z,d,h,w);
          else box(m,x,y+dy,z+dz,w,h,d);
        };
        sz(concrete,.999,.78,.073,0,.017);sz(tar,.86,.651,.033,0,.068);
        for(let j=0;j<8;j++)sz(blackTin,.816,.046,.066,.247-j*.07,.094);
      }
      vent(0,6.437,wall);vent(wall,6.438,0,true);vent(wall,1.24,0,true);
      box(concrete,0,1.71,wall+.022,1.636,2.719,.131);
      box(tar,0,1.71,wall+.086,1.456,2.547,.079);
      box(green,0,1.71,wall+.124,1.365,2.48,.061);
      box(blackTin,0,3.126,wall+.147,1.805,.092,.402);
      for(const y of [.719,2.651])box(iron,-.601,y,wall+.165,.233,.061,.041);
      for(let i=0;i<8;i++)box(iron,0,.712+i*.062,wall+.167,.792,.032,.029);
      box(iron,.509,1.571,wall+.177,.088,.277,.048);
      box(bright,.432,1.6,wall+.22,.201,.039,.043);
      box(idPlate,0,3.582,wall+.031,.652,.326,.047);
      box(concrete,0,.154,wall+.421,1.939,.531,.887);
      box(concrete,0,.018,wall+.992,2.152,.387,.374);
      const anchor=LV(wall-.623,5.721,wall+.023,true);
      return anchor;
    }
    let lv;
    if(tx&&n.tx==='tower')lv=tower();
    else {
      if(aFrame)aHead();
      else for(const x of centers)shaft(x);
      if(!lvOnly){
        if(layout==='cornerArm'&&plain&&!pair&&!aFrame){
          const elbow=fitting(root,'elbow',mods.dark?fitting.dark:fitting.steel,0,top);
          root.userData.armWidth=elbow.geometry.boundingBox.getSize(V()).x;
          const dir=V(mods.pull==='right'?1:-1,-.38,0).normalize();
          for(const [i,x] of [-1.2305,-.0905,1.2305].entries()){
            const p=stringSet(V(x,top-.4305,.143),dir,high?3:2,i);
            const q=new T.Quaternion().setFromUnitVectors(V(0,-1,0),dir);
            q.multiply(new T.Quaternion().setFromAxisAngle(up,PI/2));
            for(const [key,material] of [['roller',steel],['bumper',tar]]){
              fitting(root,key,material,p.x,p.y,p.z).quaternion.copy(q);
            }
            hv.push(p.clone().addScaledVector(dir,.083));
          }
        }
        else if(kit){
          const surface=mods.dark?fitting.dark:fitting.steel,width=1+(mods.spacing||0)/.6;
          const rail=fitting(root,'arm',surface,0,armY);
          rail.scale.x=width;
          root.userData.armWidth=rail.geometry.boundingBox.getSize(V()).x*width;
          root.userData.pinSeats=[];
          for(let i=0;i<3;i++){
            const [sx,sy,z]=armSockets[i],x=sx*width,y=armY+sy-.215;
            const extra=mods.offsets?.[i]||0,foot=i===1?.045:.095;
            const scale=1+extra/(.215+foot);
            fitting(root,'pin'+i,surface,x,y+foot*(scale-1),z).scale.y=scale;
            root.userData.pinSeats.push(V(x,y+.215+extra,z));
            hv.push(pin(x,y,z,.215));
          }
        }
        else if(hooked)hooks();
        else if(vertical)verticalHead();
        else if(suspension)suspendedPortal();
        else if(layout==='strain'&&plain&&!pair&&!aFrame)strainHead();
        else if(layout==='branch'&&single20)branchHead();
        else if(layout==='pas'&&!pair&&!aFrame&&!high)compactHead();
        else crossarm();
      }
      const ly=lvOnly?armY+.094:tx?armY-(pair?4.988:5.368):isSwitch?armY-3.90:Math.min(7.46,armY-3.18);
      const right=aFrame?legX(ly):centers[centers.length-1];
      lv=LV(right,ly);
      if(lvOnly)hv.push(...[-1,0,1].map(s=>V(s*.078,top,0)));
      if(tx)transformer(lv);
      if(isSource)switchgear();
      if(isSwitch)singleSwitch();
      if(n.guy==='single'||n.guy==='double'){
        for(const x of centers){
          guy(x,-1,armY-(lvOnly?.324:.612));
          if(n.guy==='double')guy(x,1,armY-(lvOnly?.457:.733));
        }
      }
    }
    if(mods.dark)root.traverse(o=>{if(o.material===steel)o.material=fitting.dark});
    root.userData.footToTop=n.tx==='tower'?undefined:top;
    root.userData.hv=hv;
    root.userData.lv=lv;
    return root;
  }
  build.stayMaterials={wood,agedWood,steel,bright,iron,concrete,ceramic,bronze,glassEdge,yellow,tar,rust};
  return build;
})();
