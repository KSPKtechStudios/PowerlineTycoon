// Coordinates in the save are world offsets. Everything below is built in
// the parent pole's local coordinates before batch() joins the geometry.
const addStays=(()=>{
  const T=THREE;
  const {wood,agedWood,steel,bright,iron,concrete,ceramic,bronze,glassEdge,yellow,tar,rust}=makePole.stayMaterials;
  const boxGeo=new T.BoxGeometry();
  const timberGeo=new T.CylinderGeometry(.091,.137,1,16);
  const cylinderGeo=new Map();
  const eyeGeo=new T.TorusGeometry(.041,.011,6,14);
  const egg=new T.LatheGeometry([
    [0,-.093],[.032,-.093],[.051,-.076],[.056,-.055],
    [.065,-.047],[.07,-.018],[.07,.018],[.065,.047],
    [.056,.055],[.051,.076],[.032,.093],[0,.093]
  ].map(p=>new T.Vector2(...p)),16);
  function structure(parent,x=0,y=0,z=0){
    const obj=new T.Group();
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function piece(parent,g,m,x,y,z){
    const p=new T.Mesh(g,m);
    p.position.set(x,y,z);parent.add(p);return p;
  }
  function box(parent,m,x,y,z,w,h,d){
    const p=piece(parent,boxGeo,m,x,y,z);
    p.scale.set(w,h,d);return p;
  }
  function cyl(parent,m,x,y,z,r,h,sides=10){
    if(!cylinderGeo.has(sides))cylinderGeo.set(sides,new T.CylinderGeometry(1,1,1,sides));
    const p=piece(parent,cylinderGeo.get(sides),m,x,y,z);
    p.scale.set(r,h,r);return p;
  }
  // Through-bolt with exposed threads and hex nuts on both cheeks.
  function pin(parent,y,z,w,size=1){
    cyl(parent,iron,0,y,z,.012*size,w+.082*size,8).rotation.z=Math.PI/2;
    for(const s of [-1,1]){
      cyl(parent,iron,s*(w*.5+.004*size),y,z,.031*size,.008*size,12).rotation.z=Math.PI/2;
      cyl(parent,bright,s*(w*.5+.018*size),y,z,.019*size,.022*size,6).rotation.z=Math.PI/2;
    }
  }
  function mount(head,r,prop){
    const dy=prop?-.034:0,depth=r+(prop?.105:.133);
    box(head,iron,0,dy,r-.005,.127,prop?.284:.135,.039);
    for(const s of [-1,1]){
      const x=prop?.103:.039;
      box(head,steel,s*x,dy,r+.076,.014,prop?.193:.097,.203);
    }
    if(prop){
      box(head,steel,0,dy,r-.007,.236,.192,.021);
      box(head,iron,0,dy-.088,r+.061,.199,.018,.128);
      pin(head,dy,depth,.221,1.22);
    }else{
      pin(head,dy,depth,.091,.97);
      const eye=piece(head,eyeGeo,iron,0,dy,depth);
      eye.rotation.y=Math.PI/2;eye.scale.setScalar(.78);
    }
    return {dy,depth};
  }
  function support(shaft,L,n){
    // The buried end extends past the ground point, so the bark meets the
    // slope instead of a horizontal cap hanging above the hillside.
    const stick=piece(shaft,timberGeo,makeRealPole.woodSurface(n.finish),0,(L-.344)/2,0);
    stick.scale.y=L+.416;
    stick.rotation.y=(n.id||1)*1.17;
    cyl(shaft,iron,0,L+.078,0,.094,.015,16);
    cyl(shaft,steel,0,L-.187,0,.104,.059,16);
    cyl(shaft,iron,0,L-.221,0,.106,.011,16);
    for(const s of [-1,1]){
      box(shaft,steel,.094*s,L-.118,0,.015,.305,.088);
      box(shaft,iron,.096*s,L-.201,0,.022,.052,.09);
    }
    pin(shaft,L-.205,0,.213,.91);
    if(L>2){
      cyl(shaft,tar,0,.071,0,.139,.23,16);
      cyl(shaft,iron,0,.191,0,.14,.014,16);
      cyl(shaft,steel,0,.203,0,.14,.011,16);
    }
  }
  function hardware(parent){
    // Lower eye and an open turnbuckle, with two flat rails and threaded ends.
    cyl(parent,iron,0,.121,0,.025,.422);
    cyl(parent,steel,0,.241,0,.038,.057,6);
    piece(parent,eyeGeo,bright,0,.355,0);
    const upper=piece(parent,eyeGeo,iron,0,.418,0);
    upper.rotation.y=Math.PI/2;
    cyl(parent,bright,0,.495,0,.015,.086,8);
    cyl(parent,iron,0,.542,0,.032,.032,6);
    cyl(parent,iron,0,.768,0,.032,.032,6);
    for(const s of [-1,1]){
      box(parent,steel,s*.034,.655,0,.013,.222,.026);
    }
    cyl(parent,bright,0,.8,0,.014,.188,8);
    cyl(parent,iron,0,.844,0,.029,.026,6);
  }
  function stay(shaft,L,n,grade){
    // For short spans shrink the fittings proportionally to avoid overlap.
    const scale=Math.min(1,L/3.3);
    const bottom=structure(shaft);
    bottom.scale.setScalar(scale);hardware(bottom);
    const material=n.ins==='brown'?bronze:n.ins==='glass'?glassEdge:ceramic;
    const centre=L*(n.mods?.eggPos??.5);
    const section=structure(shaft,0,centre,0);section.scale.setScalar(scale);
    if(n.mods?.egg==='old')piece(section,egg,material,0,0,0);
    else fitting(section,'stay',n.mods?.egg==='brown'?bronze:fitting.tp);
    // The porcelain and the wire are the only visible parts at the break.
    const half=(n.mods?.egg==='old'?.09:.081)*scale;
    const rod=(m,a,b,r,sides=8)=>{
      if(b-a>.001)cyl(shaft,m,0,(a+b)*.5,0,r,b-a,sides);
    };
    rod(iron,.864*scale,centre-half,.009);
    rod(iron,centre+half,L,.009);
    const top=structure(shaft,0,L,0);top.scale.setScalar(scale);
    cyl(top,iron,.021,-.233,0,.009,.346,8);
    for(const h of [-.118,-.271,-.369]){
      box(top,steel,.009,h,0,.061,.041,.039);
      cyl(top,bright,.011,h,.025,.014,.021,6).rotation.x=Math.PI/2;
    }
    rod(steel,L-.084*scale,L-.014*scale,.022);
    const start=.927*scale,stop=Math.min(centre-.371*scale,2.1/Math.max(.5,grade));
    rod(yellow,start,stop,.036,10);
    for(const t of [start,stop-.047*scale]){
      rod(iron,t,t+.044*scale,.038);
      rod(bright,t+.013*scale,t+.021*scale,.039);
    }
  }
  function post(n,a){
    const aFrame=n.pole==='a'&&!n.real;
    const top=(n.v===45?13.35:10.46)+(n.arm==='delta'?1.64:n.arm==='side'?.18:.36);
    const x=(a.leg||0)*(aFrame?.115+Math.max(0,top-a.lift)*.122:.99);
    const concretePost=n.pole==='concrete'&&!n.real;
    const r=n.real==='transformer'?.135-.03*(a.lift+.05)/11.45:
      n.real?.14-.035*(a.lift+.05)/10.65:
      (concretePost?.121:.103)+(concretePost?.09:.06)*(1-a.lift/(n.v===.23?7.91:top));
    return {x,r:Math.max(.09,r),slope:aFrame?-.122*(a.leg||0):0};
  }
  return function addStays(group,n,items){
    if(!items?.length||n.tx==='tower')return group;
    const c=Math.cos(n.yaw||0),s=Math.sin(n.yaw||0),base=height(n.x,n.z);
    const straps=new Set();
    for(const a of items){
      if(![a.dx,a.dz,a.lift].every(Number.isFinite))continue;
      const {x,r,slope}=post(n,a);
      const fx=c*a.dx-s*a.dz,fz=s*a.dx+c*a.dz;
      const fy=height(n.x+a.dx,n.z+a.dz)-base;
      const distance=Math.hypot(fx-x,fz),angle=Math.atan2(fx-x,fz);
      const head=structure(group,x,a.lift,0);head.rotation.y=angle;
      const prop=a.type==='prop';
      const id=(a.leg||0)+'/'+a.lift;
      if(!straps.has(id)){
        straps.add(id);
        const collar=structure(group,x,a.lift,0);collar.rotation.z=-Math.atan(slope);
        cyl(collar,steel,0,0,0,r+.01,.095,18);
        for(const d of [-1,1])cyl(collar,iron,0,d*.047,0,r+.011,.009,18);
      }
      const {dy,depth}=mount(head,r,prop);
      const rise=a.lift+dy-fy,run=distance-depth,L=Math.hypot(rise,run);
      if(!(L>.11))continue;
      const shaft=structure(head,0,fy-a.lift,distance);
      shaft.rotation.x=-Math.atan2(run,rise);
      if(prop)support(shaft,L,n);
      else{
        const footprint=Math.min(1,L/3.3);
        const footing=structure(head,0,fy-a.lift,distance);
        footing.scale.setScalar(footprint);
        box(footing,concrete,0,-.141,0,.362,.456,.433);
        box(footing,iron,0,.09,0,.22,.025,.251);
        for(const d of [-1,1])cyl(footing,bright,d*.076,.113,.081,.017,.024,6);
        stay(shaft,L,n,rise/L);
      }
    }
    return group;
  };
})();
