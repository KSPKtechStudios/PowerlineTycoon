// Distance along the route, in plan view. Y comes from the same world coordinates
// and conductor anchors as the 3D view. Display scales are independent on each axis.
const {drawSection,sectionAtNode}=(()=>{
  const mono='Consolas, "SFMono-Regular", monospace',sans='Bahnschrift, "Segoe UI", sans-serif';
  const fmt=(n,d=1)=>(Math.abs(n)<.5*10**-d?0:n).toFixed(d).replace('.',',').replace('-','−');
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let lastPlan,lastModels,data,key,started;

  // Junctions have no single longitudinal axis. Prefer the straightest continuous
  // pair at one voltage. Keep endpoint order consistent along a built line.
  function sectionAtNode(n){
    if(!n||!lookup.has(n.id))return null;
    const arms=adj(n.id).map(e=>({e,node:otherEnd(e,n.id)})).filter(a=>a.node);
    if(!arms.length)return null;
    let left=arms[0],right,score=-Infinity;
    for(let i=0;i<arms.length;i++)for(let j=i+1;j<arms.length;j++){
      const a=arms[i],b=arms[j];
      const x=(a.node.x-n.x)*(b.node.x-n.x)+(a.node.z-n.z)*(b.node.z-n.z);
      const rank=(a.e.v===b.e.v?3:0)-x/(dist(n,a.node)*dist(n,b.node)||1);
      if(rank>score){score=rank;left=a;right=b}
    }
    if(left.e.a===n.id&&(!right||right.e.b===n.id))[left,right]=[right,left];
    const chain=[left?.node,n,right?.node].filter(Boolean);
    const edges=[left?.e,right?.e].filter(Boolean);
    const models=chain.map(visualOf);
    if(models.some(m=>!m))return null;
    const length=edges.reduce((d,e)=>d+e.length,0);
    return {plan:{chain,edges,length,focus:n.id,shown:edges.length,available:arms.length},models};
  }

  function survey(plan,models){
    const nodes=plan.chain,posts=[],runs=[],earth=[];
    let length=0,lo=Infinity,hi=-Infinity,sag=0;
    for(let i=0;i<nodes.length;i++){
      const a=nodes[i],b=nodes[i+1],base=height(a.x,a.z);
      posts.push({at:length,base,top:base,focus:plan.focus===a.id});
      if(!b)break;
      const d=dist(a,b),v=plan.edges[i].v;
      // Include each footing and sample at least twice per terrain grid cell.
      const count=Math.max(2,Math.ceil(d/2));
      for(let j=0;j<count;j++){
        const q=j/count,y=height(mix(a.x,b.x,q),mix(a.z,b.z,q));
        earth.push([length+d*q,y]);lo=Math.min(lo,y);hi=Math.max(hi,y);
      }
      const eyes=spansBetween(models[i],models[i+1],v);
      const curves=eyes.map(([u,w])=>{
        // The game uses a parabola. Recover its exact quadratic control point
        // from the midpoint without estimating sag from the screen projection.
        const mid=hanging(u,w,v,2)[1].y,drop=(u.y+w.y)*.5-mid;
        sag=Math.max(sag,drop);hi=Math.max(hi,u.y,w.y);lo=Math.min(lo,mid,u.y,w.y);
        return {a:u.y,b:w.y,control:mid-drop,mid};
      }).sort((a,b)=>a.mid-b.mid);
      runs.push({d,curves});length+=d;
    }
    const end=posts[posts.length-1];
    earth.push([length,end.base]);lo=Math.min(lo,end.base);
    runs.forEach(({curves},i)=>{
      for(const m of curves){
        posts[i].top=Math.max(posts[i].top,m.a);
        posts[i+1].top=Math.max(posts[i+1].top,m.b);
      }
    });
    const pad=Math.max(1.7,(hi-lo)*.12);
    return {posts,runs,earth,length,lo:Math.floor(lo-pad),hi:Math.ceil(hi+pad),sag,rise:end.base-posts[0].base};
  }

  // Returns true only while the entrance sweep needs another frame. Reusing the
  // same plan and models avoids resampling the terrain during that animation.
  function drawSection(plan,models,now=performance.now(),animate=true){
    const el=$('sectionChart');
    if(!el||!plan?.chain||plan.chain.length<2||models?.length!==plan.chain.length){
      lastPlan=lastModels=data=key=null;
      if(el)el.getContext('2d').clearRect(0,0,el.width,el.height);
      return false;
    }
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return false;
    const scale=Math.min(2.5,globalThis.devicePixelRatio||1);
    const W=Math.round(w*scale),H=Math.round(h*scale);
    if(el.width!==W||el.height!==H){el.width=W;el.height=H}
    const g=el.getContext('2d');
    const id=plan.focus??'draft';
    if(id!==key){key=id;started=now}
    if(lastPlan!==plan||lastModels!==models){
      data=survey(plan,models);lastPlan=plan;lastModels=models;
      el.setAttribute('aria-label','Pituus '+fmt(data.length)+' m, maaston korkeusero '+fmt(data.rise)+' m, suurin riippuma '+fmt(data.sag,2)+' m');
    }
    const {runs,posts,earth,lo,hi,length,sag,rise}=data;
    const ink='#101c23',muted='#91aab6',light='#dfebee',soil='#6fc6bc',wire=plan.error?'#ff826e':'#ffac52';
    const left=hi>=100||lo<=-100?46:39,right=w-14,top=21,bottom=h-27;
    const px=x=>left+(right-left)*x/(length||1),py=y=>bottom-(y-lo)*(bottom-top)/(hi-lo);
    const X=posts.map(p=>px(p.at)),n=runs.length;
    const t=animate&&!reduced?.matches?clamp((now-started)/340,0,1):1;
    const front=mix(left,right,1-(1-t)**2);
    const line=(x,y,u,v,col,size=1)=>{
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=size;g.stroke();
    };
    const dot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
    const label=(s,x,y,col=muted,align='center')=>{
      g.textAlign=align;g.fillStyle=col;g.fillText(s,x,y);
    };
    g.save();g.setTransform(W/w,0,0,H/h,0,0);g.fillStyle=ink;g.fillRect(0,0,w,h);
    g.textBaseline='middle';g.font='11px '+mono;
    const unit=[1,2,5,10,20,25,50,100].find(v=>v*(bottom-top)/(hi-lo)>=13)||100;
    for(let y=Math.ceil(lo/unit)*unit;y<=hi;y+=unit){
      const at=Math.round(py(y))+.5;
      line(left-3,at,right,at,'#233640');
      label(y+' m',left-6,at,muted,'right');
    }
    const divisions=Math.max(1,Math.floor((right-left)/26));
    for(let i=1;i<divisions;i++){
      const x=Math.round(mix(left,right,i/divisions))+.5;
      line(x,top,x,bottom,'#1d3039');
    }
    // Soil area, hatch, and sampled surface trace.
    g.beginPath();
    for(const [at,y] of earth)g.lineTo(px(at),py(y));
    g.save();g.lineTo(right,bottom);g.lineTo(left,bottom);g.closePath();g.clip();
    g.fillStyle='#1c3e42';g.fillRect(left,top,right-left,bottom-top);
    g.beginPath();
    for(let x=left;x<right+bottom;x+=7){g.moveTo(x,top);g.lineTo(x-bottom+top,bottom)}
    g.lineWidth=.85;g.strokeStyle='#396161';g.stroke();g.restore();
    g.beginPath();for(const [at,y] of earth)g.lineTo(px(at),py(y));
    g.strokeStyle=soil;g.lineWidth=1.5;g.stroke();
    const sparse=runs.every((r,i)=>X[i+1]-X[i]>(r.d>=100?64:55));
    // Dimension strings collapse to a span range on dense routes.
    function dimension(x,u,s){
      const mid=(x+u)/2,gap=g.measureText(s).width/2+5;
      if(u-x>2*gap+3){line(x,10.5,mid-gap,10.5,'#47606c');line(mid+gap,10.5,u,10.5,'#47606c')}
      label(s,mid,10.5,light);
    }
    if(sparse)runs.forEach((r,i)=>dimension(X[i],X[i+1],fmt(r.d)+' m'));
    else{
      const ds=runs.map(r=>r.d),a=fmt(Math.min(...ds)),b=fmt(Math.max(...ds));
      dimension(left,right,a===b?n+' × '+a+' m':n+' jännettä   '+a+'–'+b+' m');
    }
    for(let i=0;i<=n;i++){
      const p=posts[i],x=X[i],y=py(p.base),head=py(p.top);
      if(!i||i===n||sparse){
        line(x-2.5,14,x+2.5,7,'#8ba4ac');line(x,14,x,head-3,'#40535e');
      }
      const r=p.focus?2.6:n<15?1.7:1;
      line(x,y,x,head,p.focus?'#ffffff':'#abbdc5',r);
      if(n<21){
        line(x-3.5,head,x+3.5,head,light,1.3);
        dot(x,y,p.focus?2.7:1.9,soil);
      }
    }
    function wires(){
      runs.forEach(({curves},i)=>{
        const x=X[i],u=X[i+1],lowest=curves[0];
        if(u-x>57&&py(lowest.mid)-py((lowest.a+lowest.b)/2)>3){
          g.setLineDash([3,3]);line(x,py(lowest.a),u,py(lowest.b),'#ffffff36');g.setLineDash([]);
        }
        for(let j=curves.length-1;j>=0;j--){
          const c=curves[j];
          if(j&&Math.max(Math.abs(c.a-lowest.a),Math.abs(c.b-lowest.b))*(bottom-top)/(hi-lo)<1.5)continue;
          g.beginPath();g.moveTo(x,py(c.a));g.quadraticCurveTo((x+u)/2,py(c.control),u,py(c.b));
          g.strokeStyle=j?'#ffcc8677':wire;g.lineWidth=j?1:1.65;g.stroke();
        }
      });
    }
    if(t<1){
      g.save();g.globalAlpha=.28;wires();g.restore();
      g.save();g.beginPath();g.rect(0,0,front,bottom);g.clip();wires();g.restore();
      const i=Math.max(0,X.findIndex(x=>x>=front)-1),c=runs[i].curves[0];
      const f=clamp((front-X[i])/(X[i+1]-X[i]||1),0,1);
      const y=py(c.a*(1-f)**2+2*c.control*f*(1-f)+c.b*f*f);
      line(front,y,front,bottom,'#ffb66655');dot(front,y,5,'#ffac5233');dot(front,y,2.4,'#fff5da');
    }else wires();
    posts.forEach((p,i)=>{
      if(!p.focus&&n>24)return;
      dot(X[i],py(p.top),p.focus?4:2.4,ink);dot(X[i],py(p.top),p.focus?2.7:1.35,p.focus?light:wire);
    });
    line(0,bottom+.5,w,bottom+.5,'#30434c');
    const fields=[
      ['Pituus',fmt(length)+' m',light],
      ['Δh',(rise>=.05?'+':'')+fmt(rise)+' m',soil],
      [w>=400&&n>1?'Suurin riippuma':'Riippuma',fmt(sag,2)+' m',wire]
    ];
    const size=w<355?10:11,fieldFont='500 '+size+'px '+sans,valFont='bold '+(size+1)+'px '+mono;
    let occupied=0;
    for(const field of fields){
      g.font=fieldFont;field[3]=g.measureText(field[0]).width;
      g.font=valFont;field[4]=g.measureText(field[1]).width;
      occupied+=field[3]+field[4]+6;
    }
    const shrink=Math.min(1,(w-41)/occupied);
    const gap=((w-22)/shrink-occupied)/2,baseline=h-13;
    g.translate(11,0);g.scale(shrink,1);
    let at=0;
    for(const [name,value,col,a,b] of fields){
      g.font=fieldFont;label(name,at,baseline,muted,'left');at+=a+6;
      g.font=valFont;label(value,at,baseline,col,'left');at+=b+gap;
    }
    g.restore();
    return t<1;
  }
  return {drawSection,sectionAtNode};
})();
