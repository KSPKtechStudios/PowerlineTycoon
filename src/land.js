// Perinnepelto. All distances in this file are in world metres.
const {height,roadX,makeLand,clearTrees}=(()=>{
  const T=THREE, TAU=2*Math.PI, {sin,cos,abs,min,max,sqrt}=Math;
  const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  const clamp=(a,b,x)=>min(b,max(a,x));
  const landscape=(x,z)=>{
    const rim=ease((Math.hypot(x*.98,z*.68)-94)/305);
    const ridge=ease((Math.hypot(x,z)-300)/450);
    return .44*sin(.024*x-.013*z)+.48*sin(z*.039)+.18*sin(.041*x+.037*z)
          +.23*sin(.069*x)*cos(.036*z)+.49*sin(.016*z-.013*x)
          +rim*(8+5.5*sin(.018*x-.009*z)+4.2*cos(z*.014)+2.4*sin(.034*z+.027*x)+.67*sin(.065*x-.032*z))
          +ridge*(32+14*sin(.012*x+.017*z)+15*cos(.0085*x-.007*z)+4*sin(.024*x+.045*z));
  };
  const roadX=z=>-10.95+1.68*sin(z*.025+.17)+.93*sin(z*.011-.32)+.21*cos(z*.048)
                  +ease((abs(z)-250)/210)*43*sin(z*.009);
  const a=[0];
  for(let i=1;i<=80;i++)a.push(5*i);
  for(let i=1;i<=10;i++)a.push(400+15*i);
  for(let i=1;i<=15;i++)a.push(550+30*i);
  for(let i=1;i<=15;i++)a.push(1000+72*i);
  const ticks=a.slice(1).reverse().map(v=>-v).concat(a), N=ticks.length;
  const Y=new Float32Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)Y[i+j*N]=landscape(ticks[i],ticks[j]);
  function cell(x){
    if(x>=-400 && x<400)return a.length-1+Math.floor(x/5);
    let l=0,r=N-1;
    while(r-l>1){let k=(r+l)>>1;if(ticks[k]<=x)l=k;else r=k;}
    return l;
  }
  // Match the exact diagonal and barycentric interpolation used in the mesh.
  function height(x,z){
    const i=cell(x),j=cell(z),k=i+j*N;
    const u=(x-ticks[i])/(ticks[i+1]-ticks[i]),v=(z-ticks[j])/(ticks[j+1]-ticks[j]);
    return u+v<=1?Y[k]*(1-u-v)+Y[k+1]*u+Y[k+N]*v:
      Y[k+N+1]*(u+v-1)+Y[k+1]*(1-v)+Y[k+N]*(1-u);
  }
  let clearCorridor=()=>{};
  const clearTrees=(nodes=[],edges=[])=>clearCorridor(nodes,edges);
  function makeLand(scene){
    let seed=217946;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const r=(lo,hi)=>lo+(hi-lo)*random(),choose=list=>list[Math.floor(list.length*random())];
    const colour=c=>new T.Color(c);
    function canvas(w,h=w){
      const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d');
    }
    function image(c,flip=false,srgb=true){
      const t=new T.CanvasTexture(c.canvas);
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      t.flipY=flip;t.anisotropy=4;return t;
    }
    function geo(P,U,I,V,Q){
      const g=new T.BufferGeometry();
      const attr=(name,arr,l)=>g.setAttribute(name,new T.Float32BufferAttribute(arr,l));
      attr('position',P,3);
      if(U)attr('uv',U,2);
      if(I)g.setIndex(I);
      if(V)attr('color',V,3);
      if(Q)attr('normal',Q,3);else g.computeVertexNormals();
      return g;
    }
    function place(g,m,name,receive=true,cast=false){
      const p=new T.Mesh(g,m);p.name=name;p.receiveShadow=receive;p.castShadow=cast;scene.add(p);return p;
    }
    function stroke(c,shade,width,points){
      c.beginPath();c.strokeStyle=shade;c.lineWidth=width;c.moveTo(points[0],points[1]);
      for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
      c.stroke();
    }
    function ellipse(c,x,y,rx,ry,angle,fill){
      c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=fill;c.fill();
    }
    function grit(c,intensity){
      const w=c.canvas.width,h=c.canvas.height,p=c.getImageData(0,0,w,h),d=p.data;
      for(let j=0;j<d.length;j+=4){
        const k=(random()+random()-1)*intensity;d[j]+=k;d[j+1]+=k;d[j+2]+=k;
      }
      c.putImageData(p,0,0);
    }
    const footprint=1280,S=2048,uv=x=>.5+x/footprint;
    const field=canvas(S);
    field.translate(S*.5,S*.5);field.scale(S/footprint,S/footprint);
    field.fillStyle='#60713b';field.fillRect(-650,-650,1300,1300);
    const meadow=(polygon,shade,angle,spacing,grain=false)=>{
      field.save();
      field.beginPath();polygon.forEach(([x,z])=>field.lineTo(x,z));field.closePath();
      field.strokeStyle='#596637';field.lineWidth=3.7;field.stroke();field.clip();
      field.fillStyle=shade;field.fillRect(-700,-700,1400,1400);
      field.rotate(angle);
      for(let x=-880;x<900;x+=spacing){
        field.fillStyle=random()>.5?'rgba(246,219,140,.064)':'rgba(59,63,26,.059)';
        field.fillRect(x,-900,spacing*.89,1800);
        field.fillStyle='rgba(53,61,24,.135)';field.fillRect(x,-900,grain?.32:.24,1800);
        if(grain){
          field.fillStyle='rgba(250,237,182,.24)';field.fillRect(x+.37,-900,.43,1800);
        }
      }
      for(let x=-660;x<680;x+=grain?25:33){
        for(const offset of [0,1.95]){
          field.fillStyle=grain?'rgba(90,73,30,.19)':'rgba(68,71,22,.135)';
          field.fillRect(x+offset,-900,.52,1800);
        }
      }
      field.restore();
    };
    const parcel=(x,z,w,h,ang,hue,grain=false)=>meadow([[x+2,z],[x+w,z+3],[x+w-6,z+h],[x,z+h-3]],hue,ang,grain?3.7:6.5,grain);
    parcel(-375,-340,219,155,.085,'#a9a256',true);
    parcel(236,-351,205,163,-.32,'#adb05d');
    parcel(158,90,225,129,.2,'#b6a95b',true);
    parcel(-394,70,201,253,-.21,'#869546');
    parcel(-207,291,340,141,.09,'#b3a656',true);
    parcel(-115,-448,267,125,-.35,'#9b9e50');
    parcel(-96,-264,99,124,.055,'#b1aa5d',true);
    parcel(-90,-141,91,144,-.07,'#8e9d51');
    parcel(-90,1,98,142,.15,'#baa65d',true);
    parcel(-85,144,107,117,-.06,'#91a04f');
    parcel(-20,-270,161,533,.012,'#869643');
    meadow([[5,-260],[112,-266],[129,-141],[46,-128],[3,-137]],'#98a156',.08,6.6);
    meadow([[4,-133],[72,-121],[54,59],[4,43]],'#c5b268',.005,3.8,true);
    meadow([[72,-113],[120,-117],[134,74],[57,57]],'#869049',.065,8.1);
    meadow([[3,46],[126,78],[112,218],[15,246]],'#9fac57',-.19,5.8);
    // A rough grass strip follows the road, widening into the pole corridor.
    const verge=[];
    for(let z=-632;z<=632;z+=2)verge.push(roadX(z),z);
    stroke(field,'#71843e',16,verge);
    stroke(field,'#8f9946',12.3,verge);
    stroke(field,'#737835',9.2,verge);
    stroke(field,'#a29a5b',7.4,verge);
    for(let i=0;i<11800;i++){
      const x=r(-636,636),z=r(-636,636),radius=r(.8,13);
      ellipse(field,x,z,radius*.73,radius*1.6,r(-.45,.45),random()<.55?'rgba(42,59,15,.041)':'rgba(254,226,137,.041)');
    }
    for(let i=0;i<6200;i++){
      const z=r(-260,260),x=roadX(z)+r(-10,14);
      ellipse(field,x,z,r(.1,1.3),r(.2,2),0,random()>.5?'rgba(63,80,27,.10)':'rgba(232,214,124,.12)');
    }
    // Broad variations in the grass and stubble colour, with finer detail below.
    grit(field,10);
    const fieldMap=image(field);
    fieldMap.wrapS=fieldMap.wrapT=T.MirroredRepeatWrapping;
    const micro=canvas(512);
    micro.fillStyle='#818181';micro.fillRect(0,0,512,512);
    for(let i=0;i<27500;i++){
      const x=r(0,512),y=r(0,512),v=r(45,215)|0;
      stroke(micro,'rgba('+v+','+v+','+v+',.37)',r(.7,1.9),[x,y,x+r(-2,2),y+r(-5,5)]);
    }
    grit(micro,60);
    const tile=image(micro,false,false);
    tile.wrapS=tile.wrapT=T.RepeatWrapping;
    const turf=new T.MeshStandardMaterial({map:fieldMap,roughness:1});
    turf.onBeforeCompile=s=>{
      s.uniforms.mownDetail={value:tile};
      s.fragmentShader='uniform sampler2D mownDetail;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float stalks = texture2D(mownDetail,vMapUv * 213.0).r;
        float flecks = texture2D(mownDetail,vMapUv.yx * 43.0).r;
        diffuseColor.rgb *= 1.0 + 1.27 * (stalks - 0.505) + .57 * (flecks - 0.505);
      `);
    };
    const P=[],U=[],I=[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const k=i+j*N;
      P.push(ticks[i],Y[k],ticks[j]);U.push(uv(ticks[i]),uv(ticks[j]));
      if(i+1<N&&j+1<N)I.push(k,k+N,k+1,k+1,k+N,k+N+1);
    }
    const ground=place(geo(P,U,I),turf,'Peltoaukea');

    // Gravel is finer and darker in the wheel tracks. No painted lane stripes.
    const road=canvas(512,1024),g=road.createLinearGradient(0,0,512,0);
    const shades=['#818040','#958a59','#a99470','#b7a481','#998b71','#b4a07d','#bda984','#9f9176','#b6a483','#c1af8f'];
    const stops=[0,.087,.134,.171,.218,.268,.355,.404,.448,.5];
    for(let i=0;i<stops.length;i++){g.addColorStop(stops[i],shades[i]);if(i!==9)g.addColorStop(1-stops[i],shades[i]);}
    road.fillStyle=g;road.fillRect(0,0,512,1024);
    for(let i=0;i<4400;i++){
      const x=r(0,512),y=r(0,1024);
      ellipse(road,x,y,r(.3,1.9),r(.65,3.2),r(0,TAU),random()>.44?'rgba(51,48,40,.35)':'rgba(243,239,210,.43)');
    }
    for(let i=0;i<3400;i++){
      const x=r(0,1)**2*75,y=r(0,1024);
      ellipse(road,random()>.5?x:512-x,y,r(1,6),r(3,10),r(-.6,.6),random()>.55?'rgba(94,103,43,.43)':'rgba(179,159,93,.36)');
    }
    grit(road,39);
    const gravel=image(road);
    gravel.wrapT=T.RepeatWrapping;gravel.anisotropy=8;
    const rp=[],ru=[],ri=[],across=[-3.54,-2.61,-1.7,0,1.7,2.61,3.54];
    for(let z=-660;z<=660;z+=2){
      for(let j=0;j<across.length;j++){
        const lateral=across[j],x=roadX(z)+lateral+r(-.06,.06),k=rp.length/3;
        rp.push(x,height(x,z)+.034+.067*(1-(lateral/3.55)**2),z);ru.push(.5+lateral/7.08,z/15);
        if(j>0&&z>-660)ri.push(k-8,k-1,k-7,k-1,k,k-7);
      }
    }
    place(geo(rp,ru,ri),new T.MeshStandardMaterial({map:gravel,roughness:.98,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),'Kylätie');

    // Narrow, paired tyre tracks connect the farmyards to the village road.
    const driveP=[],driveU=[],driveI=[],tracks=[];
    for (const [i,[fx,fz]] of gardens.entries()){
      const side=Math.sign(fx),z0=fz+(i%2===0?10:-12),x0=roadX(z0)+side*2.35;
      const length=abs(fx-x0)-7;
      const centre=t=>z0+(fz-z0)*t*t*(3-2*t);
      tracks.push([x0,length,side,centre]);
      const rows=Math.ceil(length);
      for(let j=0;j<=rows;j++){
        const x=x0+side*j*length/rows,t=j/rows;
        const reach=1.68+.98*(1-ease(t*7))+1.68*ease((t-.8)*5);
        for(let l=0;l<=6;l++){
          const z=centre(t)+(l/3-1)*reach;
          const k=driveP.length/3;
          driveP.push(x,height(x,z)+.043+.012*(3-abs(l-3)),z);
          driveU.push(l/6,j*.108);
          if(j&&l)driveI.push(k-8,k-1,k-7,k-1,k,k-7);
        }
      }
    }
    place(geo(driveP,driveU,driveI),new T.MeshStandardMaterial({map:gravel,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),'Pihatiet');
    const inTrack=(x,z)=>tracks.some(([x0,len,side,centre])=>{
      const t=(x-x0)*side/len;
      return t>=0&&t<1&&abs(z-centre(t))<2.1;
    });

    // Worn boundary stakes and small reflectors at bends.
    function delineators(){
      const p=[],v=[],idx=[];
      function stake(x,y,z,w,h,d,shade){
        const k=p.length/3;
        for(let i=0;i<8;i++){
          p.push(x+((i&1)?w:-w)/2,y+((i&2)?h:0),z+((i&4)?d:-d)/2);
          v.push(...colour(shade).toArray());
        }
        for(const j of [0,2,1,1,2,3,4,5,6,6,5,7,0,4,6,6,2,0,1,3,5,3,7,5,2,6,7,7,3,2,0,1,4,4,1,5])idx.push(k+j);
      }
      for(let z=-388;z<401;z+=48)for(const side of [-1,1]){
        let x=roadX(z)+side*3.09,y=height(x,z);
        stake(x,y,z,.095,.73,.11,'#81765e');
        stake(x,y+.73,z,.098,.28,.112,'#d7d4be');
        stake(x,y+.765,z,.099,.151,.117,'#343731');
        stake(x,y+.787,z,.061,.099,.12,'#fcf1d2');
      }
      const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
      place(geo(p,null,idx,v),mat,'Reunapaalut',true,true);
    }
    delineators();
    // Branch silhouettes drawn at startup. Each is carried on folded radial
    // sheets, with per-vertex crown normals to avoid flat lighting at turns.
    function crownMap(birch,blue){
      const c=canvas(384,768);
      c.lineCap='round';
      const lean=r(-17,17);
      let centre=y=>192+lean*(1-y/768);
      for(let y=751;y>35;y-=4){
        const w=(birch?12:11)*(y/751)**.84+.7;
        stroke(c,birch?'#d4d2bf':'#514632',w,[centre(y),y,centre(y-5),y-5]);
        if(birch){
          stroke(c,'#696b56',w*.21,[centre(y)-w*.37,y,centre(y-4)-w*.37,y-4]);
          if(random()<.47)stroke(c,'#393c34',r(.55,2),[centre(y)-w*.5,y,centre(y)+r(-.19,.47)*w,y-1.6]);
        }
      }
      if(birch){
        const clusters=[];
        for(let i=0;i<48;i++){
          const t=i/48,y=75+510*t,x=centre(y),dir=i%2?-1:1;
          const len=r(.54,1.08)*(44+101*sin(Math.PI*t*.91)),ax=x+dir*len;
          const ay=y-r(34,116)*min(1.3,y/190),bx=x+(ax-x)*.47,by=y+(ay-y)*.68;
          stroke(c,'#615f48',r(1.5,4.4),[x,y,bx,by,ax,ay]);
          for(let j=0;j<3;j++){
            let px=bx+(ax-bx)*r(.02,.99),py=by+(ay-by)*r(.25,1.1);
            let X=px+r(-22,32)*dir,Y=max(35,py-r(-21,62));
            stroke(c,'#56563c',1.8,[px,py,X,Y,X+6*dir,Y+18]);
            clusters.push([X,Y,r(14,32)]);
          }
        }
        clusters.push([centre(40),55,34]);
        for(const [x,y,w] of clusters){
          for(let j=0;j<12;j++){
            let x0=x+r(-w,w),y0=y+r(-w*.8,w*.9),length=r(8,51);
            const shade=choose(blue?['#405531','#627735','#718734','#809347','#536834']:['#536630','#617732','#839241','#7a883a','#89974e']);
            stroke(c,'#5d6b31',1.5,[x0,y0,x0+1,y0+length*.4,x0-4,y0+length]);
            for(let k=0;k<8;k++){
              const a=random(),xx=x0-4*a+r(-5,5),yy=y0+a*length;
              ellipse(c,xx,yy,r(1.3,4),r(2.6,7),r(-1,1),k%5?shade:'#a2ac5d');
            }
          }
        }
      }else{
        const crownEnd=blue?622:676;
        for(let j=0;j<66;j++){
          const t=(65-j)/65,y=28+t*crownEnd,x=centre(y);
          const width=(blue?149:168)*(.045+.96*t**.78)*(t>.86?1-.83*(t-.86):1);
          for(let k=0;k<5;k++){
            const d=(k%2?1:-1),length=width*r(.31,1.12),bend=r(-5,72)*sqrt(t);
            const shade=choose(blue?['#304b3e','#314f3d','#445d49','#40573a','#5b6d45']:['#354732','#405933','#485c35','#425933','#5e703f']);
            const lights=blue?'#6c825b':'#75884f';
            const xe=x+length*d,ye=y+bend-9;
            stroke(c,'#39442e',2.4,[x,y,x+.34*length*d,y+bend*.6,xe,ye]);
            const count=3+Math.floor(length*.14);
            for(let i=0;i<count;i++){
              const u=i/count,X=x+u*d*length,Y=y+bend*(1-(1-u)**1.55)-9*u*u;
              let b=r(7,39)*(.5+sqrt(t)*.5)*(1-u*.58);
              stroke(c,shade,r(2.4,6),[X,Y-3,X+7*d,Y+b*.38,X+r(6,15)*d,Y+b]);
              ellipse(c,X,Y,r(2.1,5.3),r(6.7,14),d*r(.27,1.1),shade);
              ellipse(c,X+d*4,Y-5,1.85,r(4,9),d*.68,random()<.34?lights:shade);
            }
          }
        }
      }
      return image(c,true);
    }
    const treeMats=Array.from({length:4},(_,i)=>new T.MeshLambertMaterial({
      map:crownMap(i>=2,i%2===0),alphaTest:.405,vertexColors:true
    }));
    function crownGeo(far){
      const p=[],t=[],c=[],i=[],n=[],cut=far?1:2;
      for(let sheet=0;sheet<(far?2:3);sheet++){
        const rot=sheet*Math.PI/(far?2:3),A=cos(rot),B=sin(rot);
        for(let level=0;level<=cut;level++){
          const h=level/cut,bow=(!far&&level===1?.108:0)*(sheet%2===0?1:-1);
          for(const d of [-1,1]){
            const x=d*.5*A-bow*B,z=d*.5*B+bow*A,k=p.length/3,shade=.45+.58*h;
            p.push(x,h,z);t.push(d<0?0:1,h);c.push(shade,shade,shade);
            n.push(x*1.36,.42+.59*h,z*1.36);
            if(level&&d===1)i.push(k-3,k-2,k-1,k-2,k,k-1,k-3,k-1,k-2,k-1,k,k-2);
          }
        }
      }
      return geo(p,t,i,c,n);
    }
    const crownGeos=[crownGeo(false),crownGeo(true)];
    const groves=[],patches=new Map();
    const draw=new T.Object3D();
    function tree(x,z,h,species,slender=1){
      const far=(Math.hypot(x,z)>365),near=(abs(x)<106&&abs(z)<260);
      const key=species+(far?4:near?8:0);
      if(!patches.has(key))patches.set(key,[]);
      const w=h*(species>=2?.56:.41)*r(.88,1.23)*slender;
      draw.position.set(x,height(x,z)-h*.025,z);
      draw.rotation.set(0,r(0,Math.PI),0);draw.scale.set(w,h,w);draw.updateMatrix();
      const tint=new T.Color().setRGB(r(.84,1.12),r(.92,1.08),r(.81,1.05)).multiplyScalar(r(.82,1.18));
      const item={x,z,h,w,matrix:draw.matrix.clone(),tint,hidden:false};
      groves.push(item);patches.get(key).push(item);
    }
    function farm(x,z){
      return (x>-101+sin(z*.036)*9&&x<137+12*sin(z*.041)&&abs(z)<265+6*sin(x*.05))
        || (x>-375&&x<-156&&z>-340&&z<-185)
        || (x>236&&x<441&&z>-351&&z<-188)
        || (x>158&&x<383&&z>90&&z<219)
        || (x>-394&&x<-193&&z>70&&z<323)
        || (x>-207&&x<133&&z>291&&z<432)
        || (x>-115&&x<152&&z>-448&&z<-323);
    }
    for(let i=0;i<7450;i++){
      const x=r(-535,535),z=r(-535,535);
      if(farm(x,z)||abs(x-roadX(z))<7)continue;
      const birch=sin(.05*x)*cos(z*.034)+random()>.98;
      tree(x,z,r(9,21)*(birch?.84:1),Math.floor(random()*2)+(birch?2:0));
    }
    for(let i=0;i<470;i++){
      const z=r(-249,249),x=random()>.5?-104+r(-22,10)+sin(z*.035)*8:143+r(-9,18)+cos(z*.024)*8;
      tree(x,z,r(8,19.5),choose([0,1,1,2,3]));
    }
    // Lighter windbreaks along a few field boundaries and driveways.
    for(const [x,z,H] of [[-21,-41,14],[-25,-45,10],[-24,-53,13],[-22,36,13],[-28,41,12],
      [-21,-162,16],[-26,-151,14],[-27,122,15],[-25,116,11],[-29,175,9],[-79,21,17],[-79,11,14],
      [-75,-134,12],[-73,-141,17],[53,-126,14],[51,-130,11],[43,-130,16],[50,68,17],[46,66,14],
      [55,71,10],[66,245,15],[57,239,14],[112,-155,9],[113,184,15],[115,178,15]])tree(x,z,H,choose([2,3]),1.26);
    for(let i=0;i<62;i++){
      const z=r(-250,245),x=random()>.55?roadX(z)-r(6,11):r(114,136);
      if(abs(z)>25)tree(x,z,r(1.15,3.8),choose([2,3]),1.7);
    }
    const batches=[];
    for(const [key,items] of patches){
      const far=key>=4&&key<8,near=key>=8;
      const forest=new T.InstancedMesh(crownGeos[far?1:0],treeMats[key%4],items.length);
      forest.name=key%4<2?'Kuusikko':'Koivikko';forest.castShadow=near;forest.receiveShadow=near;
      scene.add(forest);batches.push({items,forest});
    }
    // Bake broad shadow colour outside the detailed moving shadow volume.
    const originalField=canvas(S);originalField.drawImage(field.canvas,0,0);
    function repaint(){
      field.save();field.setTransform(1,0,0,1,0,0);field.drawImage(originalField.canvas,0,0);field.restore();
      for(const {items,forest} of batches){
        let j=0;
        for(const t of items)if(!t.hidden){
          forest.setMatrixAt(j,t.matrix);forest.setColorAt(j,t.tint);j++;
          const {x,z,w,h}=t;
          ellipse(field,x-h*.32,z-h*.19,h*.60,w*.37,.55,'rgba(22,39,23,.28)');
          ellipse(field,x,z,w*.58,w*.54,0,'rgba(25,41,18,.24)');
        }
        forest.count=j;forest.instanceMatrix.needsUpdate=true;
        if(forest.instanceColor)forest.instanceColor.needsUpdate=true;
        forest.computeBoundingSphere();
      }
      fieldMap.needsUpdate=true;
    }
    repaint();
    clearCorridor=(nodes,edges)=>{
      const list=Array.from(nodes instanceof Map?nodes.values():nodes);
      const ids=new Map(list.map(n=>[n.id,n]));
      const spans=[];
      for(const e of edges){
        const a=ids.get(e.a),b=ids.get(e.b);if(!a||!b)continue;
        const dx=b.x-a.x,dz=b.z-a.z;
        spans.push([a.x,a.z,dx,dz,dx*dx+dz*dz||1,e.v===.23?1.8:4.1]);
      }
      let changed=false;
      for(const t of groves){
        const limit=1.6+t.w*.39;
        let hidden=inTrack(t.x,t.z);
        for(const n of list){
          const dist=limit+(n.kind==='tx'?1.5:0);
          if((n.x-t.x)**2+(n.z-t.z)**2<dist*dist){hidden=true;break;}
        }
        if(!hidden)for(const [x,z,dx,dz,den,margin] of spans){
          const u=clamp(0,1,((t.x-x)*dx+(t.z-z)*dz)/den);
          if((t.x-x-u*dx)**2+(t.z-z-u*dz)**2<(margin+t.w*.34)**2){hidden=true;break;}
        }
        if(hidden!==t.hidden){t.hidden=hidden;changed=true;}
      }
      if(changed)repaint();
    };
    // Narrow verge plants and the first few rows of grain have a silhouette
    // above the terrain. Paths and the pole corridor stay free of tall plants.
    function plantMap(kind){
      const c=canvas(256,192),barley=kind===2;
      const shades=barley?['#a78e3e','#c5ad5c','#d7bb68','#deca78']:['#7c8732','#839634','#a4a343','#6d7828','#969d35'];
      for(let j=0;j<175;j++){
        const x=r(19,235),H=r(40,barley?176:129)*(1-.0019*abs(x-128)),y=192-H,lean=r(-18,17);
        c.fillStyle=choose(shades);c.beginPath();c.moveTo(x,193);
        c.quadraticCurveTo(x,y+14,x+lean,y);c.quadraticCurveTo(x+2,191-H*.48,x+r(1.7,4.7),193);c.fill();
        if(barley&&j%3===0){
          ellipse(c,x+lean,y,2,7,.035*lean,choose(['#daca86','#e5c968','#cfb258']));
        }
      }
      if(!barley)for(let k=0;k<23;k++){
        const x=r(31,225),y=r(18,107),d=r(-28,29);
        stroke(c,'#93953f',1.72,[x,194,x+.4*d,100,x+d,y]);
        const bloom=kind===1?choose(['#e9ead3','#f7f0dc','#d6ac38','#964b79']):'#b6af54';
        for(let i=0;i<6;i++)ellipse(c,x+d+r(-5,5),y+r(-5,5),r(.9,2.1),kind===1?2.45:4,r(-1,1),bloom);
      }
      return image(c,true);
    }
    const herbGeo=(()=>{
      const p=[],t=[],c=[],i=[],n=[];
      for(const orient of [0,Math.PI*.5]){
        let k=p.length/3;
        for(const y of [0,1])for(const x of [-.5,.5]){
          p.push(x*cos(orient)+y*.098,y,x*sin(orient)+y*.063);
          t.push(x+.5,y);const tone=y?1:.38;c.push(tone,tone,tone);n.push(x*.33,1,.05);
        }
        for(const a of [0,1,2,1,3,2,0,2,1,1,2,3])i.push(k+a);
      }
      return geo(p,t,i,c,n);
    })();
    const herbs=[[],[],[]];
    function plant(kind,x,z,w,h){
      if(inTrack(x,z))return;
      draw.position.set(x,height(x,z)-.028,z);draw.rotation.set(0,r(0,Math.PI),0);
      draw.scale.set(w,h,w);draw.updateMatrix();
      herbs[kind].push(draw.matrix.clone());
    }
    for(let i=0;i<2700;i++){
      const z=choose([r(-105,90),r(-165,177)]),a=r(3.21,6.35),x=roadX(z)+(random()>.5?a:-a);
      const flowers=sin(.59*z)+.5*sin(2*z)>.68&&random()>.70;
      plant(flowers?1:0,x,z,r(.58,1.33),r(.26,.86)*min(1,(a-3.1)*1.3+.33));
    }
    for(let i=0;i<1100;i++){
      const z=r(-100,85),x=r(-7,3.8);
      if(abs(x-roadX(z))>3.32)plant(random()<.055?1:0,x,z,r(.65,1.21),r(.18,.56));
    }
    for(let i=0;i<2180;i++){
      const x=4.2+random()**1.45*41,z=r(-118,33);
      const weight=min(1,(x-3.9)/2,(45-x)/18,(z+118)/21,(33-z)/11);
      plant(2,x,z,r(1.18,2.45),r(.35,.65)*max(.2,weight));
    }
    herbs.forEach((items,kind)=>{
      const mat=new T.MeshLambertMaterial({map:plantMap(kind),alphaTest:.49,vertexColors:true});
      const batch=new T.InstancedMesh(herbGeo,mat,items.length);
      items.forEach((m,i)=>batch.setMatrixAt(i,m));batch.receiveShadow=true;
      batch.name=['Pientareen heinikko','Niittykukat','Ohra'][kind];scene.add(batch);
    });
    return ground;
  }
  return {height,roadX,makeLand,clearTrees};
})();
