// Village buildings. A facade frame has its horizontal axis along local X,
// its normal along +Z and vertical measurements from the centre of the yard.
const makeFarm = (() => {
  const T = THREE, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const cube = new T.BoxGeometry(1,1,1);
  const rod = new T.CylinderGeometry(.5,.5,1,10);
  const gable = new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0, .5,0,0, 0,1,0],3));
  gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));
  gable.computeVertexNormals();
  let seed = 193831;
  function roll(){ seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  function paint(size,draw){
    const tile = document.createElement('canvas');
    tile.width=tile.height=size;
    const c=tile.getContext('2d');
    c.fillStyle='#fff'; c.fillRect(0,0,size,size);
    draw(c,size);
    const tex=new T.CanvasTexture(tile);
    tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;
    return tex;
  }
  const pine=paint(512,(c,n)=>{
    for(let i=0;i<7200;i++){
      c.fillStyle='rgba(36,16,6,'+(.018+roll()*.072)+')';
      c.fillRect(roll()*n,roll()*(n+100)-100,.3+roll()*1.25,8+roll()*107);
    }
    for(let x=0;x<n;x+=10){
      c.fillStyle='rgba(38,23,4,'+(roll()*.08)+')'; c.fillRect(x,0,10,n);
    }
    const dust=c.createLinearGradient(0,0,0,n);
    dust.addColorStop(0,'rgba(24,16,6,.22)'); dust.addColorStop(.14,'rgba(17,12,4,.02)');
    dust.addColorStop(.82,'rgba(17,12,4,.01)'); dust.addColorStop(1,'rgba(59,42,19,.14)');
    c.fillStyle=dust; c.fillRect(0,0,n,n);
  });
  const concrete=paint(256,(c,n)=>{
    for(let i=0;i<11000;i++){
      c.fillStyle='rgba(35,32,28,'+(roll()*.25)+')';
      c.fillRect(roll()*n,roll()*n,.4+roll()*1.5,.4+roll()*3);
    }
    for(let i=0;i<110;i++){
      c.fillStyle='rgba(47,43,35,.07)';
      c.fillRect(roll()*n,roll()*n,1+roll()*11,roll()*65);
    }
  });
  const tiles=paint(256,(c,n)=>{
    c.fillStyle='#89837a'; c.fillRect(0,0,n,n);
    for(let j=0;j<24;j++)for(let i=-1;i<4;i++){
      const shade=roll();
      c.fillStyle='rgb('+(123+shade*40)+','+(58+shade*31)+','+(41+shade*19)+')';
      c.fillRect(i*64+(j%2)*32,j*n/24,61,n/24-1.1);
    }
  });
  // Reflections of the sky and distant tree line in opaque double glazing.
  const reflected=paint(256,(c,n)=>{
    const sky=c.createLinearGradient(0,0,0,n);
    sky.addColorStop(0,'#2c414e'); sky.addColorStop(.19,'#516c7b');
    sky.addColorStop(.69,'#8ba4ab'); sky.addColorStop(1,'#506b70');
    c.fillStyle=sky; c.fillRect(0,0,n,n);
    for(let i=0;i<66;i++){
      const x=roll()*n, y=141+roll()*61+sin(7*x/n)*22;
      c.fillStyle=i<35?'#3a5050':'#243638';
      c.beginPath(); c.moveTo(x,y); c.lineTo(x-25,n); c.lineTo(x+25,n); c.fill();
    }
    c.fillStyle='rgba(216,210,182,.18)';
    c.fillRect(0,0,21,n); c.fillRect(n-32,0,32,n);
  });
  const mat=(color,map,roughness=.87,metalness=0)=>new T.MeshStandardMaterial({color,map:map||null,roughness,metalness});
  const plaster=mat(0xaca99f,concrete), brick=mat(0xffffff,tiles);
  const trim=mat(0xf1eddc), chalk=mat(0xdddcca), pineEnd=mat(0xc69b69), logs=mat(0x705038,pine);
  const shadow=mat(0x392f2a), glass=mat(0xf0faff,reflected,.23,.12);
  glass.name='Ikkunalasi';
  const iron=mat(0x363b3e,null,.56,.25), zinc=mat(0x929e9d,null,.56,.3);
  const reds=mat(0xa63626,pine), paintRed=mat(0xa43425);
  const wallColours=[0xad3f2d,0xecc270,0xb04630,0xeee4cc,0x993829,0xb4bdaf,0xeacf84];
  const roofColours=[0x495255,0x863934,0x656e70,0x803332,0x494c4d,0x384843,0x53594f];
  const siding=wallColours.map(col=>mat(col,pine));
  const battens=wallColours.map(col=>mat(new T.Color(col).multiplyScalar(.845)));
  const roofs=roofColours.map(col=>mat(col,null,.62,.18));
  const greens=mat(0x3f584e,pine), umber=mat(0x664238,pine), knob=mat(0xa79a74,null,.45,.44);
  const up=new T.Vector3(0,1,0);
  return function makeFarm(index=0){
    const i=((index%7)+7)%7;
    const farm=new T.Group();
    farm.name=['Koivula','Rantala','Mäkelä','Lehtola','Kivimäki','Niemelä','Peltola'][i];
    const [W,D,eave,rise]=[
      [11.6,8.2,4.14,3.04],[8.2,10.1,4.55,3.58],[13.4,8.6,4.18,2.7],
      [9.2,8.4,4.4,3.33],[17.8,9.6,4.8,2.96],[8.2,9.4,4.62,3.71],[12.4,8.4,4.06,2.98]
    ][i];
    const barn=i===4, endOn=i===1||i===5;
    const wall=siding[i], bat=battens[i], roof=roofs[i], door=i%2?umber:greens;
    const ridge=eave+rise, foot=barn?1.17:.66;
    let serial=0;
    function piece(geo,material,pos,w,h,d){
      const m=new T.Mesh(geo,material);
      m.name='farm-'+i+'-'+serial++;
      m.position.copy(pos); m.scale.set(w,h,d);
      m.castShadow=true; m.receiveShadow=true; farm.add(m);
      return m;
    }
    function frame(X,Z,a){
      const c=cos(a), s=sin(a);
      const p=(u,y,v)=>new T.Vector3(X+c*u+s*v,y,Z-s*u+c*v);
      const box=(m,x,y,z,w,h,d,tilt=0,geometry=cube)=>{
        const mesh=piece(geometry,m,p(x,y,z),w,h,d);
        mesh.rotation.set(0,a,tilt,'YXZ');
        return mesh;
      };
      function pipe(m,x,y,z,u,t,v,r){
        const start=p(x,y,z), end=p(u,t,v), length=start.distanceTo(end);
        const mesh=piece(rod,m,start.clone().lerp(end,.5),r*2,length,r*2);
        mesh.quaternion.setFromUnitVectors(up,end.sub(start).normalize());
        return mesh;
      }
      return {p,box,pipe};
    }
    const front=frame(0,D/2,0), back=frame(0,-D/2,PI);
    const east=frame(W/2,0,PI/2), west=frame(-W/2,0,-PI/2);
    const base=frame(0,0,0);
    // The foundation continues beneath the irregular ground at all corners.
    base.box(plaster,0,(foot-1.25)/2,0,W-.095,foot+1.25,D-.095);
    base.box(shadow,0,foot-.035,0,W-.037,.08,D-.037);
    base.box(wall,0,(foot+eave)/2,0,W,eave-foot,D);
    function side(f,width,gabled){
      const {box:b}=f;
      if(gabled)b(wall,0,eave-.01,0,width,rise+.01,1,0,gable);
      const amount=Math.round(width/(barn?.235:.183));
      for(let j=1;j<amount;j++){
        const u=(j/amount-.5)*width;
        const top=eave+(gabled?rise*(1-Math.abs(2*u/width)):0);
        b(bat,u,(top+foot)/2,.009,.038,top-foot,.022);
      }
      for(const sign of [-1,1]){
        b(barn?chalk:trim,sign*(width/2-.078),eave*.5+foot*.5,.028,.172,eave-foot+.036,.055);
      }
      b(barn?bat:chalk,0,foot+.03,.02,width,.071,.061);
      if(gabled){
        b(barn?bat:chalk,0,eave-.04,.038,width-.15,.088,.085);
      }else{
        b(shadow,0,eave-.031,.046,width,.08,.102);
      }
      for(const u of [-width*.35,width*.35]){
        b(shadow,u,.32,-.035,.39,.154,.04);
        for(let l=-1;l<=1;l++)b(iron,u,.32+l*.039,-.012,.355,.014,.026);
      }
    }
    side(front,W,endOn); side(back,W,endOn); side(east,D,!endOn); side(west,D,!endOn);

    // Double pitched standing seam roof. Profile in the XY plane of its frame.
    function pitched(f,width,depth,top,lift,sheet,small=false){
      const {box:b,pipe}=f, slope=lift/(width/2), ang=Math.atan(slope);
      const half=width/2+(small?.26:.46), len=half/cos(ang), full=depth+(small?.48:.93);
      const rim=top-half*slope, rows=Math.round(full/(small?.41:.54));
      for(const s of [-1,1]){
        const x=s*half/2, y=(top+rim)/2;
        b(sheet,x,y,0,len+.035,.13,full,-s*ang);
        for(let j=1;j<rows;j++){
          b(sheet,x+.075*s*sin(ang),y+.075*cos(ang),full*(j/rows-.5),len,.045,.028,-s*ang);
        }
        for(const z of [-full/2,full/2]){
          b(trim,x,y-.074,z,len+.055,.203,.075,-s*ang);
          b(sheet,x,y+.05,z,len+.09,.07,.092,-s*ang);
        }
        b(chalk,s*half,rim-.08,0,.077,.202,full+.037);
        if(!small){
          const edge=s*(half+.08);
          pipe(iron,edge,rim-.118,-full/2+.065,edge,rim-.118,full/2-.065,.077);
          for(let j=0;j<rows;j+=2){
            b(iron,s*half,rim-.175,full*((j+.5)/rows-.5),.19,.03,.044);
          }
          const u=s*(width/2+.095), v=s*(depth/2-.23);
          pipe(iron,edge,rim-.11,v,edge,rim-.31,v,.055);
          pipe(iron,edge,rim-.29,v,u,rim-.58,v,.055);
          pipe(iron,u,rim-.57,v,u,.34,v,.055);
          pipe(iron,u,.36,v,u+s*.22,.19,v,.055);
          for(const y of [.85,2.65])b(zinc,u,y,v,.131,.042,.131);
        }
      }
      b(sheet,0,top+.088,0,.19,.102,full+.11);
    }
    const roofFrame=frame(0,0,endOn?0:PI/2);
    const span=endOn?W:D, length=endOn?D:W;
    pitched(roofFrame,span,length,ridge,rise,roof);
    if(!barn){
      const {box:b}=roofFrame, x=-span*.118, z=-length*.208;
      b(brick,x,ridge-.21,z,.79,2.43,.67);
      b(iron,x,ridge+1.025,z,.93,.115,.81);
      for(let h of [-.175,.175])b(shadow,x+h,ridge+1.095,z,.213,.04,.32);
      b(iron,x,ridge-Math.abs(x)*rise*2/span+.098,z,.96,.092,.97,Math.atan(2*rise/span));
    }else{
      for(const z of [-length*.26,length*.26]){
        roofFrame.box(bat,0,ridge+.23,z,1.04,1.13,.97);
        for(let j=0;j<5;j++)roofFrame.box(iron,0,ridge+.02+.135*j,z,1.1,.063,1.03);
        pitched(frame(z,0,PI/2),1.02,1.03,ridge+1.055,.33,roof,true);
      }
    }

    function windowFrame(f,x,y,w,h,panes=2,lintel=true){
      const b=f.box;
      b(shadow,x,y,.033,w+.246,h+.235,.04);
      b(glass,x,y,.064,w,h,.032);
      for(const s of [-1,1]){
        b(trim,x+s*(w/2+.039),y,.086,.117,h+.166,.1);
        b(trim,x,y+s*(h/2+.024),.089,w+.227,.098,.126);
      }
      for(let j=1;j<panes;j++)b(chalk,x+w*(j/panes-.5),y,.095,.065,h,.075);
      b(trim,x,y+(h>1?.172:0)*h,.096,w,.043,.063);
      if(lintel)b(trim,x,y+h/2+.096,.097,w+.334,.073,.18);
      b(zinc,x,y-h/2-.064,.125,w+.29,.035,.231);
    }
    function frontDoor(f,x,y){
      const b=f.box;
      b(shadow,x,y+1.07,.04,1.228,2.256,.07);
      b(door,x,y+1.04,.09,1.01,2.08,.12);
      b(glass,x,y+1.57,.156,.715,.736,.045);
      for(const s of [-1,1]){
        b(trim,x+s*.57,y+1.085,.106,.114,2.174,.143);
        b(door,x+s*.35,y+1.56,.183,.042,.77,.048);
        b(door,x,y+1.56+s*.36,.183,.718,.044,.048);
      }
      b(door,x,y+1.56,.185,.054,.73,.041);
      for(let j=-2;j<=2;j++)b(door,x+j*.165,y+.571,.16,.13,.86,.036);
      b(trim,x,y+2.146,.092,1.32,.147,.194);
      b(knob,x+.391,y+.97,.184,.073,.222,.035);
      b(knob,x+.337,y+1,.237,.166,.027,.063);
      b(iron,x,y+2.41,.148,.272,.061,.319);
      b(trim,x,y+2.329,.185,.143,.135,.158);
    }
    function porch(){
      const enclosed=i===1||i===3||i===5, w=enclosed?3.25:2.88, d=enclosed?1.84:1.55;
      const floor=.635, peak=3.97, pRise=.88;
      const f=frame(0,D/2+d,0), b=f.box;
      if(enclosed){
        b(plaster,0,(floor-1.25)/2,-d/2,w-.066,floor+1.25,d+.04);
        b(wall,0,(floor+peak-pRise)/2,-d/2,w,peak-pRise-floor,d+.008);
        b(wall,0,peak-pRise-.01,.005,w,pRise+.01,1,0,gable);
        for(let j=-8;j<=8;j++){
          const h=peak-floor-pRise*Math.abs(j*.189)/(w/2);
          b(bat,j*.189,floor+h/2,.016,.034,h,.024);
        }
        for(let s of [-1,1]){
          windowFrame(frame(s*w/2,D/2+d/2,s*PI/2),0,1.95,1.1,1.17,2,false);
          b(trim,s*(w/2-.063),1.86,.017,.155,2.46,.096);
          windowFrame(f,s*1.092,2.078,.465,.953,1,false);
        }
        frontDoor(f,0,floor);
      }else{
        frontDoor(front,0,floor);
        b(logs,0,floor-.13,-d/2,w,.228,d+.05);
        b(chalk,0,floor-.084,.016,w,.18,.07);
        b(trim,0,peak-pRise-.04,-d/2,w,.19,d);
        b(bat,0,peak-pRise-.025,0,w,pRise+.02,1,0,gable);
        b(trim,0,peak-pRise-.012,.028,w+.068,.128,.09);
        for(const s of [-1,1]){
          const x=s*(w/2-.125);
          b(trim,x,(peak-pRise+floor)/2,-.102,.157,peak-pRise-floor,.157);
          b(plaster,x,(floor-1.25)/2,-.102,.27,floor+1.25,.27);
          for(const y of [.78,1.54])b(trim,x,y,-d/2,.121,.109,d);
          for(let j=1;j<=7;j++)b(chalk,x,1.15,-j*d/8,.059,.76,.081);
          b(trim,.766*x,2.706,-.105,.87,.086,.097,s*.808);
        }
      }
      pitched(frame(0,D/2+d/2,0),w,d,peak,pRise,roof,true);
      for(let j=0;j<3;j++){
        const y=floor-(j+1)*.164;
        b(plaster,0,(y-1.25)/2,.182+j*.324,1.98,y+1.25,.336);
        b(chalk,0,y,.19+j*.324,2.05,.048,.347);
      }
    }
    if(!barn){
      for(const s of [-1,1]){
        const n=W>12?2:1;
        for(let j=0;j<n;j++){
          const u=n===2?2.707+j*(W*.5-3.995):W*.322;
          windowFrame(front,s*u,2.11,n===2?1.47:1.672,1.54,i===3?3:2);
        }
        for(const f of [east,west]){
          windowFrame(f,s*D*.242,2.11,1.56,1.516);
        }
      }
      const count=W>11?4:3;
      for(let j=0;j<count;j++)windowFrame(back,W*((j+.5)/count-.5),2.11,1.537,1.525);
      for(const f of (endOn?[front,back]:[east,west])){
        if(i===2||i===6)windowFrame(f,0,eave+1.04,1.175,1.184);
        else for(const s of [-1,1])windowFrame(f,s*1.12,eave+1.058,1.037,1.24,2,false);
      }
      porch();
    }else{
      for(const f of [front,back]){
        for(const u of [-7,-4.2,4.2,7])windowFrame(f,u,2.311,1.7,.89,3,false);
        const b=f.box;
        b(shadow,0,1.511,.043,5,4.463,.13);
        b(iron,0,3.759,.129,7.77,.141,.174);
        for(const s of [-1,1]){
          const x=s*1.154;
          b(bat,x,1.816,.153,2.268,3.532,.15);
          for(let j=-5;j<=5;j++)b(wall,x+.197*j,1.772,.242,.043,3.44,.038);
          for(let j of [-1,1]){
            b(chalk,x+j*1.069,1.824,.28,.112,3.527,.072);
            b(chalk,x,1.84+j*1.677,.28,2.215,.125,.072);
          }
          b(chalk,x,1.842,.282,3.855,.128,.069,s*1.014);
          for(let y of [.726,2.978])b(iron,x+s*.876,y,.337,.551,.089,.056);
          b(iron,s*.201,1.653,.337,.06,.36,.065);
        }
      }
      for(const f of [east,west]){
        for(let j=-1;j<=1;j++)windowFrame(f,j*2.88,2.303,1.75,.949,3,false);
        f.box(shadow,0,eave+.934,.045,1.314,1.53,.129);
        for(let j=0;j<8;j++)f.box(bat,0,eave+.259+j*.185,.15,1.251,.137,.142);
      }
    }
    // Rural service mast, insulator bracket and black insulated drop into the wall.
    const serviceX=W*.5-.38, serviceY=eave+.926, serviceZ=D/2+.622;
    const p=front.pipe;
    p(zinc,serviceX,1.108,.619,serviceX,serviceY,.619,.043);
    for(const y of [1.804,eave-.788])front.box(iron,serviceX,y,.326,.091,.068,.625);
    front.box(iron,serviceX,serviceY-.061,.68,.093,.092,.227);
    front.box(iron,serviceX,serviceY-.059,.8,.125,.128,.12);
    front.box(zinc,serviceX,1.477,.166,.361,.622,.254);
    p(iron,serviceX,1.122,.62,serviceX,1.28,.233,.033);
    farm.userData.service=new T.Vector3(serviceX,serviceY-.06,serviceZ+.233);

    // A small stack of firewood under a sheet metal lean-to.
    if(i===0||i===2||i===5){
      const f=frame(-W/2-2.917,-.716,.125), b=f.box;
      for(const s of [-1,1]){
        for(const t of [-1,1])b(logs,s*1.293,.367,t*.567,.132,3.257-s*.29,.131);
        b(logs,0,1.918,s*.561,2.92,.133,.119,-.109);
        b(logs,0,.182,s*.473,2.812,.153,.143);
      }
      b(iron,0,2.047,0,3.295,.114,1.789,-.109);
      for(let j=0;j<7;j++)for(let k=0;k<11;k++){
        const x=(k-5)*.212+(j%2)*.054, y=.348+j*.198;
        if(y>1.703-x*.115)continue;
        const tip=.516+.06*sin(2.6*j+k*5.311);
        f.pipe(logs,x,y,-.55,x,y,tip,.097);
        f.pipe(pineEnd,x,y,tip-.008,x,y,tip+.005,.086);
      }
    }
    if(!barn){
      const f=frame(2.937,D/2+3.082,-.096);
      f.box(logs,0,.087,0,.108,2.308,.115);
      f.box(i%2?greens:paintRed,0,1.101,.129,.421,.518,.228);
      f.box(iron,0,1.376,.138,.469,.056,.314);
      f.box(chalk,0,1.188,.251,.277,.072,.013);
    }
    return farm;
  };
})();
