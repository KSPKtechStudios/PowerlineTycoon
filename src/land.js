// Perinnepelto. All distances in this file are in world metres.
const {height,roadX,roadXs,nearRoad,makeLand,clearTrees,updateLand,landCover,landFarms}=(()=>{
  const T=THREE, TAU=2*Math.PI, {sin,cos,abs,min,max,sqrt}=Math;
  const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  const clamp=(a,b,x)=>min(b,max(a,x));
  const tag=String(WORLD_SEED||'Särkilahti').normalize('NFC');
  const traditional=tag==='Särkilahti';
  let code=0x811c9dc5;
  for(let i=0;i<tag.length;i++)code=Math.imul(code^tag.charCodeAt(i),0x01000193);
  function hash(x,z,k=0){
    let h=code^Math.imul(x,0x9e3779b1)^Math.imul(z,0x7f4a7c15)^Math.imul(k,0x60642e25);
    h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
    return (h^(h>>>16))>>>0;
  }
  const roll=(x,z,k)=>hash(x,z,k)/4294967296;
  const phases=Array.from({length:13},(_,i)=>roll(i,0,85)*TAU);
  const px=phases[0],pz=phases[1],hill=phases[2];
  const home=(x,z)=>{
    const rim=ease((Math.hypot(x*.98,z*.68)-94)/305);
    const ridge=ease((Math.hypot(x,z)-300)/450);
    return .44*sin(.024*x-.013*z)+.48*sin(z*.039)+.18*sin(.041*x+.037*z)
          +.23*sin(.069*x)*cos(.036*z)+.49*sin(.016*z-.013*x)
          +rim*(8+5.5*sin(.018*x-.009*z)+4.2*cos(z*.014)+2.4*sin(.034*z+.027*x)+.67*sin(.065*x-.032*z))
          +ridge*(32+14*sin(.012*x+.017*z)+15*cos(.0085*x-.007*z)+4*sin(.024*x+.045*z));
  };
  const homeRoad=z=>-10.95+1.68*sin(z*.025+.17)+.93*sin(z*.011-.32)+.21*cos(z*.048)
                  +ease((abs(z)-250)/210)*43*sin(z*.009);
  function landscape(x,z){
    const d=max(abs(x),abs(z));
    if(traditional&&d<395)return home(x,z);
    const a=sin(.00387*x+.00413*z+px),b=sin(.0024*x-.00324*z+pz);
    const c=sin(.007*x-.00374*z+hill+1.6*a),e=cos(.0028*x+.00932*z+phases[3]+b*.57);
    const rolling=10+12*a+9*b+6*c+4*e+3.4*sin(.012*x+.0037*z+px+e*1.35)
      +1.48*cos(.0185*x-.021*z+phases[4]+a*1.47)+.84*sin(.031*x+.016*z+phases[5])
      +.51*sin(.057*z+.013*x+hill)*cos(.033*x-.017*z+px);
    if(d>=565)return rolling;
    let old=home(x,z);
    if(!traditional)old+=.37*sin(.029*x+px)*cos(.032*z+pz)+.46*sin(.037*z+phases[4]);
    return old+(rolling-old)*ease((d-(traditional?395:145))/(traditional?170:420));
  }
  const values=new Float32Array(512*512),tags=new Float64Array(512*512);
  tags.fill(NaN);
  function sample(i,j){
    const n=(i&511)+((j&511)<<9),id=i*16777216+j;
    if(tags[n]!==id){tags[n]=id;values[n]=landscape(i*5,j*5)}
    return values[n];
  }
  function height(x,z){
    const i=Math.floor(x/5),j=Math.floor(z/5),u=x/5-i,v=z/5-j;
    if(!u&&!v)return sample(i,j);
    return u+v<=1?sample(i,j)*(1-u-v)+sample(i+1,j)*u+sample(i,j+1)*v:
      sample(i+1,j+1)*(u+v-1)+sample(i+1,j)*(1-v)+sample(i,j+1)*(1-u);
  }
  function roadX(z,i=0){
    const p=roll(i,46,3)*TAU,t=roll(i,43,9)*TAU;
    const rural=i*640-11+48*sin(.00571*z+p)+25*sin(.0083*z+t)+5.7*cos(.0171*z+p*2)+1.2*sin(.037*z-t);
    if(i||abs(z)>=545)return rural;
    const old=homeRoad(z);
    return old+(rural-old)*ease((abs(z)-(traditional?365:235))/(traditional?180:310));
  }
  function nearRoad(x,z){
    const i=Math.round(x/640);let dx=x-roadX(z,i);
    if(abs(dx)>236){
      const other=x-roadX(z,i+Math.sign(x-i*640));
      if(abs(other)<abs(dx))dx=other;
    }
    return dx;
  }
  function roadXs(z,xMin,xMax){
    const out=[];
    for(let i=Math.ceil((xMin-100)/640);i<=Math.floor((xMax+100)/640);i++){
      const x=roadX(z,i);if(x>=xMin&&x<=xMax)out.push(x);
    }
    return out;
  }
  const regions=new Map();
  function region(i,j){
    const key=i*16777216+j;
    if(regions.has(key))return regions.get(key);
    if(regions.size>240)regions.delete(regions.keys().next().value);
    const plots=[],row={plots,farm:null};regions.set(key,row);
    const R=k=>roll(i,j,k);
    if(!i&&abs(j)<=1)return row;
    if(R(4)<.20)return row;
    const z=480*j+120*(R(1)-.5),side=R(5)<.5?-1:1;
    const road=roadX(z,i),x=road+side*(42+R(3)*51);
    function parcel(x,z,w,h,ang,k){
      const grain=R(k+1)<.47;
      const colour=grain?['#c1ad63','#afa457','#b9ac68'][Math.floor(R(k+2)*3)]
        :['#92a154','#879745','#a3ac59','#929b51'][Math.floor(R(k+2)*4)];
      plots.push({x,z,w,h,ca:cos(ang),sa:sin(ang),ang,grain,colour});
    }
    const ang=(R(6)-.5)*.49;
    parcel(road+side*112,z,91+R(7)*22,111+R(8)*61,ang,12);
    if(R(9)>.20)parcel(road-side*102,z+40*(R(13)-.5),64+R(10)*30,81+R(11)*82,-ang*.6,16);
    if(R(0)>.24){
      const start=z+R(17)*30-15;
      row.farm={x,z,side,id:-(1000+(i+100000)*200000+j+100000),laneX:roadX(start,i)+side*2.35,laneZ:start};
    }
    return row;
  }
  function landFarms(x,z,radius){
    const out=[];
    for(let i=Math.ceil((x-radius-210)/640);i<=Math.floor((x+radius+210)/640);i++){
      for(let j=Math.ceil((z-radius-65)/480);j<=Math.floor((z+radius+65)/480);j++){
        const f=region(i,j).farm;
        if(f&&(x-f.x)**2+(z-f.z)**2<=radius*radius)out.push(f);
      }
    }
    return out;
  }
  function ruralPlot(x,z){
    const i=Math.round(x/640),j=Math.round(z/480);
    for(const p of region(i,j).plots){
      const dx=x-p.x,dz=z-p.z;
      if(abs(dx*p.ca+dz*p.sa)<p.w&&abs(dz*p.ca-dx*p.sa)<p.h)return p;
    }
    return null;
  }
  function clearing(x,z){
    return sin(.0202*x+.0091*z+px)+.73*sin(.0211*z+phases[6])+cos(.0117*x-.0142*z+pz)>2.15;
  }
    function homeField(x,z){
      return (x>-101+sin(z*.036)*9&&x<137+12*sin(z*.041)&&abs(z)<265+6*sin(x*.05))
        || (x>-375&&x<-156&&z>-340&&z<-185)
        || (x>236&&x<441&&z>-351&&z<-188)
        || (x>158&&x<383&&z>90&&z<219)
        || (x>-394&&x<-193&&z>70&&z<323)
        || (x>-207&&x<133&&z>291&&z<432)
        || (x>-115&&x<152&&z>-448&&z<-323);
    }
  function landCover(x,z){
    if(homeField(x,z))return x>4&&x<64&&z>-115&&z<58?'#c9b873':'#a2ad68';
    const p=ruralPlot(x,z);
    if(p)return p.grain?'#c7b675':'#a6b16c';
    return clearing(x,z)?'#85995f':'#537969';
  }
  let clearCorridor=()=>{},refresh=()=>{};
  const clearTrees=(nodes=[],edges=[])=>clearCorridor(nodes,edges);
  const updateLand=(x,z,distance)=>refresh(x,z,distance);
  function makeLand(scene){
    let seed=traditional?217946:code;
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
    const footprint=1280,S=2048;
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
    stroke(field,'#a29a5b',7.4,verge);stroke(field,'#515359',6.4,verge);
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
    // Sample in world metres so streamed chunks and LOD changes share the
    // same stones, moss and wheel tracks. Preserve the seed's field colours.
    function texture(name){
      const t=new T.TextureLoader().load(gameMedia[name]);
      t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;return t;
    }
    const grass=texture('field'),forestFloor=texture('forest'),trail=texture('trail'),sand=texture('sand');
    function terrainShader(shader,road){
      shader.vertexShader='varying vec3 terrainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nterrainPos=(modelMatrix*vec4(position,1.)).xyz;');
      shader.uniforms.surfaceA={value:road?trail:grass};
      shader.uniforms.surfaceB={value:road?sand:forestFloor};
      shader.uniforms.variation={value:tile};
      shader.fragmentShader='varying vec3 terrainPos; uniform sampler2D surfaceA,surfaceB,variation;\n'+shader.fragmentShader;
      const paint=road?`
        float verge=smoothstep(.22,.485,abs(vMapUv.x-.5));
        vec3 textureTint=mix(texture2D(surfaceB,uvGround*.48).rgb,texture2D(surfaceA,uvGround*.42).rgb,verge);
        diffuseColor.rgb*=clamp(.34+3.45*textureTint,vec3(.39),vec3(1.7));
      `:`
        float shadeFloor=1.-smoothstep(.059,.19,diffuseColor.g);
        float cluster=smoothstep(.40,.58,texture2D(variation,uvGround*.012).r);
        vec3 blades=mix(texture2D(surfaceA,uvGround*.13).rgb,texture2D(surfaceA,skew*.19).rgb,cluster);
        vec3 moss=texture2D(surfaceB,skew*.31).rgb;
        vec3 textureTint=mix(blades,moss,shadeFloor);
        float detail=dot(textureTint,vec3(.25,.62,.13));
        vec3 tint=textureTint/max(.028,detail);
        diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.),tint,.31)*clamp(.46+4.1*detail,.46,1.9),.94-.48*farMix);
        diffuseColor.rgb*=.91+.18*texture2D(variation,uvGround*.024).r;
      `;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 uvGround=terrainPos.xz;
        vec2 skew=mat2(.8,.6,-.6,.8)*uvGround;
        float farMix=smoothstep(30.,148.,length(vViewPosition));
        `+paint+`
        float grainHeight=dot(textureTint,vec3(.3,.55,.15));
      `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 roughSlope=vec2(dFdx(grainHeight),dFdy(grainHeight));
        normal=normalize(normal+vec3(-roughSlope,0.)*(1.-farMix)*1.25);
      `);
    }
    turf.onBeforeCompile=s=>terrainShader(s,false);
    function dirt(mat){
      mat.onBeforeCompile=s=>terrainShader(s,true);return mat;
    }
    const ground=new T.Group();scene.add(ground);
    ground.name='Särkilahden maasto';ground.material=turf;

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
    // World-space longitudinal UVs carry the centre line across streamed tiles.
    function pavement(){
      const w=512,h=1024,c=canvas(w,h),pixels=c.getImageData(0,0,w,h),a=pixels.data;
      let state=71723;
      const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
      for(let y=0;y<h;y++){
        const phase=y*TAU/h;
        for(let x=0;x<w;x++){
          const lane=abs(x-w*.5),edge=lane+noise()*3+1.6*sin(phase*8);
          const chip=(noise()+noise()+noise()-1.5)*22;
          const grain=chip+sin(x*.49+sin(phase*4))*1.6+cos(phase*7+x*.091)*1.8;
          const rut=abs(lane-115-.9*sin(phase*3));
          const tone=80+grain-10*Math.exp(-((rut-52)**2)/560)+Math.max(0,lane-206)*.23;
          const line=abs(lane-213)<3.8||(lane<3.6&&y<256);
          const value=line&&noise()>.045?213+grain:edge>238?134+grain*1.6:tone;
          const k=4*(y*w+x);a[k]=value+(edge>238?13:-2);a[k+1]=value;a[k+2]=value+(edge>238?-18:line?-13:3);a[k+3]=255;
        }
      }
      c.putImageData(pixels,0,0);
      for(let i=0;i<9;i++){
        c.beginPath();let x=noise()*430+45,y=noise()*875;
        c.moveTo(x,y);
        for(let k=0;k<16;k++)c.lineTo(x+=noise()*6-3,y+=noise()*8);
        c.strokeStyle='rgba(25,27,24,.34)';c.lineWidth=.65+noise();c.stroke();
      }
      const map=image(c);map.wrapT=T.RepeatWrapping;map.anisotropy=12;
      return new T.MeshStandardMaterial({map,roughness:.89,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
    }
    const asphalt=pavement();
    const gravel=image(road);
    gravel.wrapT=T.RepeatWrapping;gravel.anisotropy=8;
    const rp=[],ru=[],ri=[],across=[-3.54,-2.61,-1.7,0,1.7,2.61,3.54];
    for(let z=-640;z<=640;z+=2){
      for(let j=0;j<across.length;j++){
        const lateral=across[j],x=roadX(z)+lateral+r(-.003,.003),k=rp.length/3;
        rp.push(x,height(x,z)+.034+.067*(1-(lateral/3.55)**2),z);ru.push(.5+lateral/7.08,z/14.16);
        if(j>0&&z>-640)ri.push(k-8,k-1,k-7,k-1,k,k-7);
      }
    }
    place(geo(rp,ru,ri),asphalt,'Maantie');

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
    place(geo(driveP,driveU,driveI),dirt(new T.MeshStandardMaterial({map:gravel,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})),'Pihatiet');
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
    function sway(shader){
      shader.uniforms.breeze=breezeTime;
      shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 pos=instanceMatrix[3].xz;
          float wave=sin(breeze*1.12+pos.x*.37+pos.y*.17)+.36*sin(2.4*breeze+pos.y);
          transformed.x+=.018*wave*position.y*position.y;
        #endif
      `);
    }
    for(const m of treeMats)m.onBeforeCompile=sway;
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
      if(farm(x,z)||abs(nearRoad(x,z))<7||ruralPlot(x,z))continue;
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
      return changed;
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
    const wild=[];
    herbs.forEach((items,kind)=>{
      const mat=new T.MeshLambertMaterial({map:plantMap(kind),alphaTest:.49,vertexColors:true});
      mat.onBeforeCompile=sway;wild.push(mat);
      const batch=new T.InstancedMesh(herbGeo,mat,items.length);
      items.forEach((m,i)=>batch.setMatrixAt(i,m));batch.receiveShadow=true;
      batch.name=['Pientareen heinikko','Niittykukat','Ohra'][kind];scene.add(batch);
    });
    // The full-resolution rim around every chunk is identical at all
    // distances. Triangulate coarse boundary cells as fans to meet it.
    const templates=new Map(),tiles=new Map();
    function template(step){
      if(templates.has(step))return templates.get(step);
      const points=[],indices=[],byIndex=new Map();
      function v(x,z){
        const id=x+z*65;
        if(!byIndex.has(id)){byIndex.set(id,points.length/2);points.push(x,z)}
        return byIndex.get(id);
      }
      for(let z=0;z<64;z+=step)for(let x=0;x<64;x+=step){
        if(step===1||x*z!==0&&x+step<64&&z+step<64){
          const a=v(x,z),b=v(x+step,z),c=v(x,z+step),d=v(x+step,z+step);
          indices.push(a,c,b,b,c,d);
        }else{
          const mid=v(x+step/2,z+step/2),ring=[];
          for(let k=0;k<step;k+=x===0?1:step)ring.push(v(x,z+k));
          for(let k=0;k<step;k+=z+step===64?1:step)ring.push(v(x+k,z+step));
          for(let k=0;k<step;k+=x+step===64?1:step)ring.push(v(x+step,z+step-k));
          for(let k=0;k<step;k+=z===0?1:step)ring.push(v(x+step-k,z));
          for(let k=0;k<ring.length;k++)indices.push(mid,ring[k],ring[(k+1)%ring.length]);
        }
      }
      const result={points,indices};templates.set(step,result);return result;
    }
    const gravelMat=dirt(new T.MeshStandardMaterial({map:gravel,roughness:.98,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide}));
    function surface(patch){
      const {x,z,step}=patch,{points,indices}=template(step),P=[],U=[];
      for(let k=0;k<points.length;k+=2){
        const a=points[k],b=points[k+1];
        P.push(x+a*5,sample(x/5+a,z/5+b),z+b*5);
        U.push(a/64,b/64);
      }
      const mat=new T.MeshStandardMaterial({map:image(patch.c),roughness:1});
      mat.onBeforeCompile=turf.onBeforeCompile;
      const floor=new T.Mesh(geo(P,U,indices),mat);floor.name='Peltoaukea';floor.receiveShadow=step<=2;
      patch.floor=floor;patch.group.add(floor);
    }
    function roads(patch){
      const {x,z,step,lanes,cols}=patch;
      for(let i=Math.ceil((x-100)/640);i<=Math.floor((x+420)/640);i++)cols.push(i);
      for(const f of landFarms(x+160,z+160,364)){
        const len=abs(f.x-f.laneX)-7;
        lanes.push({a:f.laneX,b:f.laneZ,dx:f.side*len,dz:f.z-f.laneZ});
      }
      if(step>1)return;
      const rp=[],ru=[],ri=[];
      function ribbon(rows,len,width,point){
        for(let l=0;l<=rows;l++){
          const t=l/rows;
          for(let j=0;j<=6;j++){
            const offset=(j/3-1)*width;
            const [a,b]=point(t,offset),k=rp.length/3;
            rp.push(a,height(a,b)+(width>3?.034:.041)+.067*(1-(offset/width)**2),b);
            ru.push(j/6,width>3?b/14.16:t*len/15);
            if(j&&l)ri.push(k-8,k-1,k-7,k-1,k,k-7);
          }
        }
      }
      for(const i of cols)if(x===i*640&&(i||z< -640||z>=640))ribbon(192,320,3.54,(t,d)=>{
        const b=z+t*320;return [roadX(b,i)+d,b];
      });
      if(rp.length){
        const m=new T.Mesh(geo(rp,ru,ri),asphalt);m.name='Maantie';m.receiveShadow=true;
        patch.group.add(m);patch.asphalt=m;rp.length=ru.length=ri.length=0;
      }
      for(const l of lanes)if(l.a>=x&&l.a<x+320&&l.b>=z&&l.b<z+320){
        ribbon(Math.ceil(abs(l.dx)),abs(l.dx),1.85,(t,d)=>[l.a+t*l.dx,l.b+ease(t)*l.dz+d]);
      }
      if(rp.length){
        const m=new T.Mesh(geo(rp,ru,ri),gravelMat);m.name='Kylätie';m.receiveShadow=true;
        patch.group.add(m);patch.road=m;
      }
    }
    function paint(patch){
      const {x,z,step,c,lanes,cols}=patch;
      const size=c.canvas.width,saved=seed;
      seed=hash(x,z,27);
      c.save();c.setTransform(size/320,0,0,size/320,0,0);c.translate(-x,-z);
      c.fillStyle='#63743c';c.fillRect(x,z,320,320);
      if(x<640&&x>=-640&&z<640&&z>=-640){
        c.drawImage(field.canvas,(x+640)*S/1280,(z+640)*S/1280,S/4,S/4,x,z,320,320);
      }
      for(let i=Math.ceil((x-355)/640);i<=Math.floor((x+675)/640);i++){
        for(let j=Math.ceil((z-270)/480);j<=Math.floor((z+590)/480);j++){
          for(const p of region(i,j).plots){
            c.save();c.translate(p.x,p.z);c.rotate(p.ang);
            c.fillStyle=p.colour;c.fillRect(-p.w,-p.h,p.w*2,p.h*2);
            c.strokeStyle='#5e793d';c.lineWidth=2.2;c.strokeRect(-p.w,-p.h,p.w*2,p.h*2);
            if(step<=4)for(let a=-p.w+2;a<p.w;a+=p.grain?3.8:6.4){
              c.fillStyle='rgba(52,63,26,.17)';c.fillRect(a,-p.h,.48,2*p.h);
              c.fillStyle='rgba(243,220,172,.075)';c.fillRect(a+.48,-p.h,1.66,2*p.h);
            }
            c.restore();
          }
        }
      }
      for(let k=0;k<(step<=2?240:30);k++){
        const w=r(3,14);
        ellipse(c,x+r(0,320),z+r(0,320),w,w*1.6,r(-.5,.5),random()<.5?'rgba(42,59,15,.045)':'rgba(254,226,137,.041)');
      }
      for(const i of cols){
        if(i===0&&z>=-640&&z<640)continue;
        const list=[];
        for(let b=z-8;b<=z+328;b+=4)list.push(roadX(b,i),b);
        stroke(c,'#819344',14,list);stroke(c,'#91a04d',10,list);
        stroke(c,'#857e66',7.1,list);stroke(c,'#515359',6.3,list);
      }
      for(const l of lanes){
        const path=[];
        for(let i=0;i<=24;i++)path.push(l.a+l.dx*i/24,l.b+l.dz*ease(i/24));
        stroke(c,'#bca884',3.3,path);
        ellipse(c,l.a+l.dx+Math.sign(l.dx)*7,l.b+l.dz,15,12,0,'#99a453');
      }
      for(const {items,forest} of patch.batches){
        let j=0;
        for(const t of items)if(!t.hidden){
          forest.setMatrixAt(j,t.matrix);forest.setColorAt(j,t.tint);j++;
          const {x,z,w,h}=t;
          ellipse(c,x-h*.32,z-h*.19,h*.60,w*.37,.55,'rgba(22,39,23,.28)');
          ellipse(c,x,z,w*.58,w*.54,0,'rgba(25,41,18,.24)');
        }
        forest.count=j;forest.instanceMatrix.needsUpdate=true;
        if(forest.instanceColor)forest.instanceColor.needsUpdate=true;
        forest.computeBoundingSphere();
      }
      c.restore();patch.floor.material.map.needsUpdate=true;seed=saved;
    }
    let corridors=[];
    function cut(patch){
      const spans=corridors.filter(a=>a.x0<patch.x+320&&a.x1>patch.x&&a.z0<patch.z+320&&a.z1>patch.z);
      let changed=false;
      for(const {items} of patch.batches)for(const t of items){
        const hidden=spans.some(a=>{
          const u=clamp(0,1,((t.x-a.x)*a.dx+(t.z-a.z)*a.dz)/a.den);
          return (t.x-a.x-u*a.dx)**2+(t.z-a.z-u*a.dz)**2<(a.margin+t.w*.34)**2;
        });
        if(t.hidden!==hidden){t.hidden=hidden;changed=true}
      }
      return changed;
    }
    const cutHome=clearCorridor;
    clearCorridor=(nodes,edges)=>{
      const list=Array.from(nodes instanceof Map?nodes.values():nodes);
      const ids=new Map(list.map(n=>[n.id,n]));
      const homeChanged=cutHome(list.filter(n=>abs(n.x)<700&&abs(n.z)<700),edges);
      corridors=[];
      function add(a,b,margin){
        const dx=b.x-a.x,dz=b.z-a.z;
        corridors.push({x:a.x,z:a.z,dx,dz,den:dx*dx+dz*dz||1,margin,
          x0:min(a.x,b.x)-14,x1:max(a.x,b.x)+14,z0:min(a.z,b.z)-14,z1:max(a.z,b.z)+14});
      }
      for(const a of list)add(a,a,a.kind==='tx'?3.4:1.9);
      for(const e of edges){
        const a=ids.get(e.a),b=ids.get(e.b);if(a&&b)add(a,b,e.v===.23?1.8:4.1);
      }
      for(const p of tiles.values())if(cut(p)||homeChanged&&p.home)paint(p);
    };
    function woods(p){
      if(p.step>4)return;
      seed=hash(p.x,p.z,5);
      const groups=[[],[],[],[]];
      for(let j=0;j<(p.step===1?635:p.step===2?390:154);j++){
        const x=p.x+r(0,320),z=p.z+r(0,320);
        if(abs(x)<535&&abs(z)<535||abs(nearRoad(x,z))<7||ruralPlot(x,z)||clearing(x,z))continue;
        if(p.lanes.some(l=>{const t=clamp(0,1,(x-l.a)/l.dx);return abs(z-l.b-l.dz*ease(t))<6&&abs(x-l.a-t*l.dx)<13}))continue;
        const birch=sin(.05*x+px)*cos(z*.034+pz)+random()>.98;
        const species=Math.floor(random()*2)+(birch?2:0);
        const h=r(9,21)*(birch?.84:1),w=h*(birch?.56:.41)*r(.88,1.23);
        draw.position.set(x,height(x,z)-h*.025,z);draw.rotation.set(0,r(0,Math.PI),0);draw.scale.set(w,h,w);draw.updateMatrix();
        const tint=new T.Color().setRGB(r(.84,1.12),r(.92,1.08),r(.81,1.05)).multiplyScalar(r(.82,1.18));
        groups[species].push({x,z,h,w,matrix:draw.matrix.clone(),tint,hidden:false});
      }
      groups.forEach((items,i)=>{
        if(!items.length)return;
        const forest=new T.InstancedMesh(crownGeos[p.step===1?0:1],treeMats[i],items.length);
        forest.name=i<2?'Kuusikko':'Koivikko';forest.castShadow=forest.receiveShadow=p.step===1;
        p.group.add(forest);p.batches.push({items,forest});
      });
      cut(p);
    }
    function dispose(p){
      p.group.removeFromParent();p.floor.material.map.dispose();p.floor.material.dispose();p.floor.geometry.dispose();
      if(p.road)p.road.geometry.dispose();
      if(p.asphalt)p.asphalt.geometry.dispose();
      for(const b of p.batches)b.forest.dispose();
      p.c.canvas.width=p.c.canvas.height=1;
    }
    function build(task){
      const {x,z,step,key}=task,old=tiles.get(key);
      const p={x,z,step,group:new T.Group(),cols:[],lanes:[],batches:[],
        home:x<640&&x>=-640&&z<640&&z>=-640,c:canvas(step===1?512:step===2?192:step===4?96:48)};
      surface(p);roads(p);woods(p);paint(p);
      if(old)dispose(old);
      ground.add(p.group);tiles.set(key,p);
    }
    // Close-range ground cover moves with the player's region, not their
    // individual steps. The same seed restores each cluster after returning.
    const rock=new T.IcosahedronGeometry(1,1),stoneMat=new T.MeshStandardMaterial({map:forestFloor,color:0xbbc5c6,roughness:.96});
    const verts=rock.attributes.position;
    for(let i=0;i<verts.count;i++){
      const x=verts.getX(i),z=verts.getZ(i),y=verts.getY(i);
      const k=.97+.17*sin(x*5.7+z*2.7+y*2.1);
      verts.setXYZ(i,x*k,y*k,z*k);
    }
    rock.computeVertexNormals();
    const strips=new Map();
    let lastStrip='';
    function vergeDetails(cx,cz,range){
      const size=36,X=Math.floor(cx/size),Z=Math.floor(cz/size),side=range<96?2:range<170?1:-1;
      const stamp=X+':'+Z+':'+side;if(stamp===lastStrip)return;
      lastStrip=stamp;
      const needed=new Set(),saved=seed;
      for(let i=X-side;i<=X+side;i++)for(let j=Z-side;j<=Z+side;j++){
        const key=i+':'+j;needed.add(key);
        if(strips.has(key))continue;
        seed=hash(i,j,925);
        const grouped=[[],[],[]],group=new T.Group();
        for(let q=0;q<154;q++){
          const x=(i+random())*size,z=(j+random())*size;
          const dx=abs(nearRoad(x,z));
          if(dx<3.36||ruralPlot(x,z)||inTrack(x,z))continue;
          const edge=dx<6.4,forest=!clearing(x,z)&&dx>9;
          if(!edge&&!forest&&random()<.58)continue;
          const kind=forest&&random()<.045?2:random()<.057?1:0;
          const w=kind===2?r(.14,.66):r(.34,1.08);
          const h=kind===2?w*r(.44,.9):r(.13,.5)*(edge?1.23:.82);
          draw.position.set(x,height(x,z)-.03,z);
          draw.rotation.set(0,r(0,TAU),0);draw.scale.set(w,h,w*.85);draw.updateMatrix();
          grouped[kind].push(draw.matrix.clone());
        }
        grouped.forEach((items,k)=>{
          if(!items.length)return;
          const mesh=new T.InstancedMesh(k===2?rock:herbGeo,k===2?stoneMat:wild[k],items.length);
          items.forEach((m,idx)=>mesh.setMatrixAt(idx,m));mesh.receiveShadow=true;
          mesh.castShadow=k===2;group.add(mesh);
        });
        strips.set(key,group);ground.add(group);
      }
      for(const [key,group] of strips)if(!needed.has(key)){
        group.removeFromParent();for(const mesh of group.children)mesh.dispose();strips.delete(key);
      }
      seed=saved;
    }
    let focusX=Infinity,focusZ=Infinity,tasks=[];
    refresh=(x,z,distance)=>{
      if(!Number.isFinite(x)||!Number.isFinite(z))return;
      vergeDetails(x,z,distance);
      if(abs(x-focusX)>80||abs(z-focusZ)>80){
        focusX=x;focusZ=z;tasks=[];
        const cx=Math.round(x/320),cz=Math.round(z/320),want=new Set();
        for(let i=cx-7;i<cx+7;i++)for(let j=cz-7;j<cz+7;j++){
          const a=i*320,b=j*320,d=max(abs(a+160-x),abs(b+160-z)),key=i*16777216+j;
          const old=tiles.get(key);
          const step=d<=525?1:d<=720?2:d<=970?4:8;
          want.add(key);
          if(old?.step!==step)tasks.push({x:a,z:b,d,key,step,old:!!old});
        }
        for(const [key,p] of tiles)if(!want.has(key)){dispose(p);tiles.delete(key)}
        tasks.sort((a,b)=>a.d-b.d);
      }
      // Never leave a gap around a teleport. Preload distant cells little
      // by little, prioritising the closest view-dependent upgrades.
      const end=performance.now()+4;
      while(tasks.length){
        const t=tasks[0];
        if(performance.now()>end&&(t.old||t.d>max(1050,distance*1.7)))break;
        build(tasks.shift());
      }
    };
    refresh(0,0,10);
    return ground;
  }
  return {height,roadX,roadXs,nearRoad,makeLand,clearTrees,updateLand,landCover,landFarms};
})();
