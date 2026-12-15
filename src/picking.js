// The terrain is piecewise linear. Walk grid crossings and each cell's
// u + v = 1 diagonal in order, not a series of equally spaced ray samples.
const {terrainHit,surfaceRoute}=(()=>{
  // Match land.js, including the wider cell on either side of the inner grid.
  const tick=i=>i < -80 ? -415 : i > 80 ? 415 : i*5;
  const cell=(x,d)=>Math.min(80,Math.max(-81,d<0?Math.ceil(x/5)-1:Math.floor(x/5)));
  function walk(x,z,dx,dz,start,stop,visit){
    const sx=Math.sign(dx),sz=Math.sign(dz);
    let ix=cell(x+dx*start,dx),iz=cell(z+dz*start,dz),t=start;
    while(t<stop && ix>=-81 && ix<=80 && iz>=-81 && iz<=80){
      const x0=tick(ix),x1=tick(ix+1),z0=tick(iz),z1=tick(iz+1);
      const tx=sx?((sx>0?x1:x0)-x)/dx:Infinity;
      const tz=sz?((sz>0?z1:z0)-z)/dz:Infinity;
      const exit=Math.min(tx,tz,stop);
      const w=x1-x0,d=z1-z0,den=dx*d+dz*w;
      if(den!==0){
        const diag=((x1-x)*d+(z0-z)*w)/den;
        if(diag>t && diag<exit && visit(diag))return;
      }
      if(exit>t && visit(exit))return;
      if(exit>=stop)return;
      if(tx<=tz)ix+=sx;
      if(tz<=tx)iz+=sz;
      t=Math.max(t,exit);
    }
  }
  function terrainHit(ray){
    const {x,y,z}=ray.origin,{x:dx,y:dy,z:dz}=ray.direction;
    let start=0,stop=Infinity;
    // Clip first so that the camera can be well outside the playable map.
    if(dx===0){if(Math.abs(x)>410)return null}
    else{
      const u=(-410-x)/dx,v=(410-x)/dx;
      start=Math.max(start,Math.min(u,v));stop=Math.min(stop,Math.max(u,v));
    }
    if(dz===0){if(Math.abs(z)>410)return null}
    else{
      const u=(-410-z)/dz,v=(410-z)/dz;
      start=Math.max(start,Math.min(u,v));stop=Math.min(stop,Math.max(u,v));
    }
    if(stop<start)return null;
    const point=t=>new THREE.Vector3(x+t*dx,y+t*dy,z+t*dz);
    const gap=t=>y+t*dy-height(x+t*dx,z+t*dz);
    let prev=start,above=gap(start),hit=null;
    if(above<0)return null; // A nearer slope already hides the play area.
    if(above===0)return point(start);
    if(!Number.isFinite(stop))return dy<0?point(start-above/dy):null;
    walk(x,z,dx,dz,start,stop,t=>{
      const next=gap(t);
      if(next<=0){
        hit=point(prev+(t-prev)*above/(above-next));
        return true;
      }
      prev=t;above=next;
    });
    return hit;
  }
  // Height above the chord between the two bases in metres. When voltage
  // is supplied, include the sag of this individual span from hanging().
  function surfaceRoute(a,b,v){
    const x=a.x,z=a.z,dx=b.x-x,dz=b.z-z,len2=dx*dx+dz*dz;
    if(!len2)return 0;
    const low=height(x,z),rise=height(b.x,b.z)-low;
    const k=v==null?0:4*Math.min(3.8,Math.max(.085,len2*(v===.23?.00079:.00057)));
    let prev=0,last=0,peak=0;
    walk(x,z,dx,dz,0,1,t=>{
      const h=height(x+dx*t,z+dz*t)-low-rise*t;
      peak=Math.max(peak,h+k*t*(1-t));
      if(k>0){
        // On this triangle the ground is linear and the wire is parabolic.
        const slope=(h-last)/(t-prev),crest=.5+slope/(2*k);
        if(crest>prev && crest<t)
          peak=Math.max(peak,last+slope*(crest-prev)+k*crest*(1-crest));
      }
      prev=t;last=h;
    });
    return peak;
  }
  return {terrainHit,surfaceRoute};
})();
