// North is -Z. Cache a map beyond the viewport to keep panning continuous.
let insetCache=null;
function drawMapBase(ctx,w,h,centerX,centerZ,range){
 const unit=range/160,span=range*2,size=320;
 if(!insetCache||insetCache.range!==range||Math.abs(centerX-insetCache.x)>range*.45||Math.abs(centerZ-insetCache.z)>range*.45){
   const x=Math.round(centerX/unit)*unit,z=Math.round(centerZ/unit)*unit;
   const sheet=document.createElement('canvas');sheet.width=sheet.height=size;
   const g=sheet.getContext('2d',{alpha:false});
   for(let j=0;j<size;j+=2){
     const north=z+(j-size/2)*unit;
     for(let i=0;i<size;i+=2){
       g.fillStyle=landCover(x+(i-size/2)*unit,north);g.fillRect(i,j,2,2);
     }
   }
   g.setTransform(1/unit,0,0,1/unit,size*.5-x/unit,size*.5-z/unit);
   const path=new Path2D();
   for(let i=Math.floor((x-range-110)/640);i<=Math.ceil((x+range+110)/640);i++){
     for(let j=0;j<=size;j+=2){const u=z+(j-size/2)*unit;
       if(j===0)path.moveTo(roadX(u,i),u);else path.lineTo(roadX(u,i),u);
     }
   }
   g.lineWidth=3.4*unit;g.strokeStyle='#625e49';g.stroke(path);
   g.lineWidth=2*unit;g.strokeStyle='#f6e5bb';g.stroke(path);
   insetCache={x,z,range,sheet};
 }
 const u=(centerX-insetCache.x)/unit+size/4,v=(centerZ-insetCache.z)/unit+size/4;
 ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(insetCache.sheet,u,v,size/2,size/2,0,0,w,h);
 ctx.setTransform(w/range,0,0,h/range,w/2-centerX*w/range,h/2-centerZ*h/range);
}
function drawMap(){
 if($('mini').hidden||$('hud').classList.contains('off'))return;
 const m=$('radar'),ctx=m.getContext('2d'),w=m.width,h=m.height,k=mapRange/800;
 drawMapBase(ctx,w,h,view.x,view.z,mapRange);
 ctx.save();ctx.translate(view.x,view.z);ctx.rotate(-view.yaw);
 const reach=clamp(view.r*.48,44*k,260*k);
 ctx.fillStyle='#ffffff2e';ctx.strokeStyle='#ffffffaa';ctx.lineWidth=2*k;
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,reach,-PI*.5-.68,-PI*.5+.68);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 for(const n of farms){ctx.fillStyle='#904634';ctx.fillRect(n.x-7*k,n.z-6*k,14*k,12*k)}
 for(const e of s.edges){
   const a=lookup.get(e.a),b=lookup.get(e.b);ctx.strokeStyle='#171d1c';ctx.lineWidth=10*k;ctx.beginPath();ctx.moveTo(a.x,a.z);ctx.lineTo(b.x,b.z);ctx.stroke();
   ctx.strokeStyle=mapPower?(edgeLive(e)?'#9effbb':'#ff7167'):e.v===.23?'#99e3fe':e.v===45?'#ff8b67':'#ffce54';ctx.lineWidth=5*k;ctx.stroke()
 }
 for(const n of s.nodes){
   ctx.fillStyle=n.kind==='source'?'#ff7b32':n.kind==='tx'?'#fff':'#203640';const r=(n.kind==='pole'?4:9)*k;
   ctx.fillRect(n.x-r,n.z-r,r*2,r*2);
   if(n.id===(lineStart?.id||selected)){ctx.strokeStyle='#ffffff';ctx.lineWidth=k*4;ctx.beginPath();ctx.arc(n.x,n.z,k*14,0,PI*2);ctx.stroke()}
 }
 ctx.translate(view.x,view.z);ctx.rotate(-view.yaw);ctx.scale(k,k);ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(-14,14);ctx.lineTo(0,8);ctx.lineTo(14,14);ctx.closePath();
 ctx.fillStyle='#fff';ctx.strokeStyle='#182421';ctx.lineWidth=4;ctx.fill();ctx.stroke();
}
let mapRange=800;
function changeScale(up){
 mapRange=clamp(up?mapRange/2:mapRange*2,400,3200);
 $('mapScale').textContent=metres(mapRange);
 $('mapNear').disabled=mapRange===400;$('mapFar').disabled=mapRange===3200;
}
function mapGo(x,z){
 const p=V(x,height(x,z)+3,z),r=clamp(view.r,65,215);
 if(Math.hypot(view.x-x,view.z-z)>980){startView();Object.assign(view,{x,z,lift:3,r,pitch:.89});previewDirty=true}
 else flyTo(p,r,.89,view.yaw);
}
