// North-up inset. Only the land survey is cached; the network lives on top.
function drawMapBase(ctx,w,h){
  if(w<=0||h<=0)return;
  let base=drawMapBase.cache;
  if(!base || base.width!==w || base.height!==h){
    const sheet=document.createElement('canvas'),size=800;
    sheet.width=sheet.height=size;
    const c=sheet.getContext('2d',{alpha:false,willReadFrequently:true});
    const source=terrain.material.map.image;
    // The field texture spans 1280 m, north at its upper edge (flipY=false).
    // Its meadow polygons, field rows and baked tree shadows map 1:1 here.
    const crop=source.width*800/1280,margin=(source.width-crop)/2;
    c.imageSmoothingQuality='high';
    c.drawImage(source,margin,margin,crop,crop,0,0,size,size);
    const raster=c.getImageData(0,0,size,size),pixels=raster.data;
    const N=161,H=new Float32Array(N*N);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++)H[j*N+i]=height(5*i-400,5*j-400);
    // A reduced, slightly cooler range than the scene keeps markers distinct.
    // Sample the elevation gradient per 5 m cell for NW relief shading.
    for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
      const k=j*N+i;
      const light=Math.max(-17,Math.min(14,(H[k+N+1]-H[k])*5));
      for(let dy=0;dy<5;dy++){
        let p=((j*5+dy)*size+i*5)*4;
        for(let dx=0;dx<5;dx++,p+=4){
          const r=pixels[p],g=pixels[p+1];
          const open=Math.min(1,Math.max(0,(g-115)/29));
          const gold=Math.min(1,Math.max(0,(r-g+14)/23))*open;
          const tone=light+(g-112-open*37-gold*20)*.50;
          pixels[p]=79+open*81+gold*45+tone;
          pixels[p+1]=119+open*54+gold*14+tone;
          pixels[p+2]=99+open*17+gold*15+tone;
        }
      }
    }
    c.putImageData(raster,0,0);
    c.translate(400,400);c.lineJoin='round';c.lineCap='round';
    // Follow the same triangle diagonal as the terrain. Separate major contours
    // at 10 m from intervening 5 m contours without introducing a square grid.
    const major=new Path2D(),minor=new Path2D();
    function contour(x,z,h0,h1,h2,step){
      const low=Math.min(h0,h1,h2),high=Math.max(h0,h1,h2);
      for(let y=5*Math.ceil(low/5);y<high;y+=5){
        const path=y%10===0?major:minor;
        const a=h0>y,b=h1>y,d=h2>y;
        if(a!==b)path.moveTo(x+step*(y-h0)/(h1-h0),z);
        else path.moveTo(x,z+step*(y-h0)/(h2-h0));
        if(b!==d){
          const f=(y-h1)/(h2-h1);
          path.lineTo(x+step*(1-f),z+step*f);
        }else path.lineTo(x,z+step*(y-h0)/(h2-h0));
      }
    }
    for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
      const k=j*N+i,x=5*i-400,z=5*j-400;
      contour(x,z,H[k],H[k+1],H[k+N],5);
      contour(x+5,z+5,H[k+N+1],H[k+N],H[k+1],-5);
    }
    c.strokeStyle='rgba(28,66,56,.30)';c.lineWidth=1.6;c.stroke(minor);
    c.strokeStyle='rgba(27,57,51,.34)';c.lineWidth=2.2;c.stroke(major);
    const road=new Path2D(),lanes=new Path2D();
    road.moveTo(roadX(-400),-400);
    for(let z=-398;z<=400;z+=2)road.lineTo(roadX(z),z);
    for(const [i,[fx,fz]] of gardens.entries()){
      const side=Math.sign(fx),z=fz+(i%2===0?10:-12),x=roadX(z)+side*2.35;
      const end=fx-side*7;
      // Same smoothstep centreline as the gravel tracks from makeLand().
      lanes.moveTo(roadX(z),z);lanes.lineTo(x,z);
      lanes.bezierCurveTo(x+(end-x)/3,z,x+2*(end-x)/3,fz,end,fz);
      c.fillStyle='#ccc49e';c.beginPath();c.ellipse(fx,fz,15,12,0,0,Math.PI*2);c.fill();
    }
    c.strokeStyle='#5e7059';c.lineWidth=12.4;c.stroke(road);
    c.strokeStyle='#f0e2bf';c.lineWidth=5.1;c.stroke(lanes);
    c.strokeStyle='#fff0ce';c.lineWidth=7.8;c.stroke(road);
    c.beginPath();c.rect(-400,-400,800,800);c.rect(-380,-380,760,760);
    c.fillStyle='rgba(8,29,39,.33)';c.fill('evenodd');
    c.strokeStyle='rgba(253,254,232,.64)';c.lineWidth=2;
    c.setLineDash([12,10]);c.strokeRect(-380,-380,760,760);
    base=document.createElement('canvas');base.width=w;base.height=h;
    const dest=base.getContext('2d',{alpha:false});
    dest.imageSmoothingQuality='high';dest.drawImage(sheet,0,0,w,h);
    drawMapBase.cache=base;
  }
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(base,0,0);ctx.restore();
}
