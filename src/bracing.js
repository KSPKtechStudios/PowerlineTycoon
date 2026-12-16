// Per-post offsets live in world coordinates, so turning a crossarm never turns the anchors.
let braceTarget=null,braceMoving=-1,braceType='wire',braceLift=9.35,braceLeg=0,braceDraft=null;
const paired=n=>n.kind==='source'||n.kind==='tx'&&n.tx==='pair'||n.kind==='pole'&&['pair','a'].includes(n.pole);
const mountLimit=n=>n.real?10.4:(n.v===45?12.9:n.v===.23?7.2:n.arm==='kit'?9.85:10.1)+(n.mods?.rise||0);
const braceText=t=>t==='wire'?'Harus':'Tukipylväs';
const polar=a=>Math.round((Math.atan2(a.dx,-a.dz)*180/PI+360)%360)%360+'°';
const offText=a=>polar(a)+'  ·  '+Math.hypot(a.dx,a.dz).toFixed(1).replace('.',',')+' m';
const supportList=n=>{
 if(n.stays)return n.stays;
 if(!n.guy||n.guy==='none')return [];
 const yaw=n.yaw||0,c=Math.cos(yaw),d=Math.sin(yaw),base=mountLimit(n)-.27;
 const item=(x,z,leg=0,lift=base)=>({type:'wire',dx:x*c+z*d,dz:z*c-x*d,leg,lift});
 if(n.real){
   const count=n.guy==='double'?2:1,source=REAL_DATA[n.real][n.variant||'A'];
   const v=n.real==='corner'&&source.stays.length===count?n.variant:(count===2?'A':'C');
   return REAL_DATA.corner[v].stays.map(({x,z},i)=>{
     const lift=count===1?10.32:i?10.18:10.34;
     return {...item(x,z,0,lift),ref:[v,i,lift]};
   });
 }
 const r=n.v===45?7.1:n.v===.23?4.7:5.9,both=paired(n)&&n.pole!=='a';
 return (both?[-1,1]:[0]).flatMap(leg=>(n.guy==='double'?[-1,1]:[-1]).map(dir=>item(leg*1.3365,r*dir,leg||(n.pole==='a'?dir:0))));
};
const braceGhost=new T.Group();
const braceFace=new T.MeshBasicMaterial({color:0xffae51,transparent:true,opacity:.88,depthTest:false});
const braceBeam=new T.Mesh(new T.CylinderGeometry(1,1,1,12),braceFace);
const braceFoot=new T.Mesh(new T.TorusGeometry(.36,.044,8,36),braceFace);
braceFoot.rotation.x=-PI/2;braceFoot.renderOrder=19;braceBeam.renderOrder=18;
braceGhost.add(braceFoot,braceBeam);scene.add(braceGhost);
function clearBraceGhost(){braceDraft=null;braceGhost.visible=false}
clearBraceGhost();
function openBracing(n=lookup.get(selected),stay=false){
 if(!arguments.length&&n&&dist(n,view)>Math.max(28,view.r))n=null;
 if(n?.tx==='tower'||n?.kind==='farm'){toast('Valitse pylväs tai pylväsmuuntamo.',true);return}
 changeMode('stay');
 if(!n){hints();return}
 braceTarget=n;selected=n.id;braceMoving=-1;braceLift=mountLimit(n)-.7;braceLeg=paired(n)?-1:0;
 $('editor').hidden=false;$('summaryCard').hidden=true;$('buildInfo').hidden=true;$('bracing').hidden=false;
 $('heading').textContent='Tuenta';$('eyebrow').textContent=title(n)+'  /  '+num(n.id);
 if(!stay)flyTo(V(n.x,height(n.x,n.z)+3.6,n.z),24,.96,view.yaw);
 bracePanel();hints();
}
function cancelAnchor(){
 braceMoving=-1;clearBraceGhost();clearPreview();bracePanel();hints();
}
function changeSupports(items,cost,message){
 if(studio){
   braceTarget.guy='none';braceTarget.stays=items;braceMoving=-1;clearBraceGhost();
   rebuildStudio();renderStudio();toast(message);return;
 }
 if(!affordable(cost)){toast('Kassa ei riitä.',true);return}
 memo();pay(cost);braceTarget.guy='none';braceTarget.stays=items;
 rebuild(true);cancelAnchor();toast(message+(cost&&!s.sandbox?'   −'+euros(cost):''));
}
function grabAnchor(i){
 const a=supportList(braceTarget)[i];if(!a)return;
 braceMoving=i;braceType=a.type;braceLift=a.lift;braceLeg=a.leg;
 bracePanel();
}
function bracePanel(keep=null){
 const n=braceTarget;if(!n)return;
 const items=supportList(n),pan=studio?$('studioSupports'):$('bracing'),initial=items[braceMoving];
 pan.innerHTML='<div class="switch"><button id="wireOption">Harus</button><button id="propOption">Tukipylväs</button></div>'+
 (paired(n)?'<div class="switch"><button id="leftLeg">Vasen jalka</button><button id="rightLeg">Oikea jalka</button></div>':'')+
 '<div class="row spread"><label for="heightCtrl">Kiinnityskorkeus</label><b id="heightLabel"></b></div><input id="heightCtrl" type="range" min="1.5" step="0.01" max="'+mountLimit(n)+'">'+
 '<p class="note">'+(braceMoving<0?'Aseta alapää napsauttamalla maata. Vedä numeroa siirtääksesi tukea.':'Valitse tuelle '+(braceMoving+1)+' uusi paikka tai vahvista korkeus.')+'</p>'+
 '<details id="exactStay"><summary>Aseta suunta ja etäisyys</summary><div class="coordRow"><label>Suunta (°)<input id="stayAngle" type="number" step="any"></label><label>Etäisyys (m)<input id="stayDist" type="number" min="0.6" max="30" step="any"></label></div><small>0° pohjoiseen · 90° itään</small><button class="plain full" id="placeExact" '+(initial?'hidden':'')+'>Lisää tuki</button></details>'+
 '<div class="stayList">'+items.map((a,i)=>'<div class="row"><button class="plain grow '+(i===braceMoving?'sel':'')+'" data-dragstay="'+i+'">'+(i+1)+'   '+braceText(a.type)+'<small>'+offText(a)+'</small></button><button class="plain ic" data-cutstay="'+i+'" title="Poista tuki">'+icon('trash')+'</button></div>').join('')+'</div>'+
 (braceMoving>=0?'<div class="row"><button class="plain grow" id="cancelAnchor">Peruuta</button><button class="primary grow" id="saveAnchor">Vahvista</button></div>':'<div class="row spread bracePrice"><span>'+braceText(braceType)+'</span><b>'+(s.sandbox?'Vapaa':euros(braceType==='wire'?145:420))+'</b></div><button id="finishBraces" class="primary full">Valmis</button>');
 const angle=$('stayAngle'),range=$('stayDist'),exact=$('exactStay');
 angle.value=keep?.angle??(initial?+((Math.atan2(initial.dx,-initial.dz)*180/PI+360)%360).toFixed(2):90);
 range.value=keep?.range??(initial?+Math.hypot(initial.dx,initial.dz).toFixed(2):6);
 const originalA=String(angle.value),originalR=String(range.value);
 exact.open=!!keep?.open;
 function readFields(){
   const base={type:braceType,lift:braceLift,leg:braceLeg};
   if(initial&&!keep?.dirty&&String(angle.value)===originalA&&String(range.value)===originalR)return {...initial,...base};
   const theta=parseFloat(angle.value)*PI/180,d=parseFloat(range.value);
   if(!Number.isFinite(theta+d)||d<.6||d>30)return null;
   return {...base,dx:Math.sin(theta)*d,dz:-Math.cos(theta)*d};
 }
 function showValues(){
   const a=readFields();if(a)previewBraceItem(a,!!braceIssue(a));else clearBraceGhost();
 }
 const applyValues=()=>{const a=readFields();if(a)commitBrace(a);else toast('Tarkista suunta ja etäisyys (0,6–30 m).',true)};
 angle.oninput=range.oninput=showValues;
 angle.onkeydown=range.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();applyValues()}};
 exact.ontoggle=()=>{if(exact.isConnected){if(exact.open)showValues();else clearBraceGhost()}};
 $('placeExact').onclick=applyValues;
 const pick=(id,on,fn)=>{if($(id)){$(id).classList.toggle('sel',on);$(id).onclick=()=>{fn();bracePanel({angle:angle.value,range:range.value,open:exact.open,dirty:keep?.dirty||String(angle.value)!==originalA||String(range.value)!==originalR})}}};
 pick('wireOption',braceType==='wire',()=>braceType='wire');pick('propOption',braceType==='prop',()=>braceType='prop');
 pick('rightLeg',braceLeg===1,()=>braceLeg=1);pick('leftLeg',braceLeg===-1,()=>braceLeg=-1);
 $('heightCtrl').value=braceLift;
 $('heightCtrl').oninput=()=>{braceLift=+$('heightCtrl').value;$('heightLabel').textContent=braceLift.toFixed(2).replace('.',',')+' m';
 if(braceMoving>=0||exact.open)showValues()};
 $('heightCtrl').oninput();
 for(const b of $$('[data-dragstay]'))b.onclick=()=>grabAnchor(+b.dataset.dragstay);
 for(const b of $$('[data-cutstay]'))b.onclick=()=>changeSupports(items.filter((a,i)=>i!==+b.dataset.cutstay),0,'Tuki poistettu');
 if($('finishBraces')){ $('finishBraces').hidden=!!studio;$('finishBraces').onclick=cancelEdit }
 if($('cancelAnchor'))$('cancelAnchor').onclick=cancelAnchor;
 if($('saveAnchor'))$('saveAnchor').onclick=applyValues;
}
function basePt(a){
 const x=braceTarget.x+a.dx,z=braceTarget.z+a.dz;
 return V(x,height(x,z)+.13,z);
}
function anchorAt(p){
 if(!braceTarget)return -1;
 return supportList(braceTarget).findIndex(a=>{
   const pt=to2(basePt(a));return pt&&Math.hypot(p.x-pt.x,p.y-pt.y)<15;
 });
}
function braceAt(p){
 const pos=groundAt(p);if(!braceTarget||!pos)return null;
 let dx=pos.x-braceTarget.x,dz=pos.z-braceTarget.z;
 if(angleLock){const d=Math.hypot(dx,dz),a=Math.round(Math.atan2(dx,dz)*12/PI)*PI/12;dx=d*Math.sin(a);dz=d*Math.cos(a)}
 return {dx,dz,type:braceType,leg:braceLeg,lift:braceLift};
}
function braceIssue(a){
 if(!a)return 'Valitse alapään paikka maastosta.';
 const d=Math.hypot(a.dx,a.dz);
 if(d<.6||d>30)return 'Valitse paikka 0,6–30 m pylväästä.';
 if(basePt(a).y>height(braceTarget.x,braceTarget.z)+a.lift-.1)return 'Maasto nousee kiinnityskohdan yli.';
 if(supportList(braceTarget).some((b,i)=>i!==braceMoving&&Math.hypot(a.dx-b.dx,a.dz-b.dz)<.21))return 'Tässä kohdassa on jo tuki.';
 return '';
}
function previewBraceItem(a,bad){
 const n=braceTarget,p=basePt(a),q=V(n.x,height(n.x,n.z)+a.lift,n.z),r=a.leg*(n.pole==='a'?.115+(mountLimit(n)+.7-a.lift)*.122:.99);
 q.x+=r*Math.cos(n.yaw||0);q.z-=r*Math.sin(n.yaw||0);
 braceBeam.position.copy(p).lerp(q,.5);
 const radius=a.type==='wire'?.034:.121;
 braceBeam.scale.set(radius,p.distanceTo(q),radius);braceBeam.quaternion.setFromUnitVectors(UP,q.sub(p).normalize());
 braceFoot.position.copy(p);braceFace.color.setHex(bad?0xff3f24:0xff9f28);
 braceGhost.visible=true;braceDraft=a;
}
function hoverBrace(p){
 const i=anchorAt(p);
 if(i>=0&&braceMoving<0){canvas.style.cursor='grab';measure(p,'Siirrä tukea '+(i+1));return}
 const hit=studio?null:hitTest(p).node;
 if(hit&&hit!==braceTarget&&braceMoving<0&&hit.tx!=='tower'){
   hovered=hit;canvas.style.cursor='pointer';measure(p,'Valitse '+title(hit).toLowerCase());return;
 }
 if(!braceTarget)return;
 const a=braceAt(p);if(!a)return;
 const issue=braceIssue(a);canvas.style.cursor='crosshair';previewBraceItem(a,!!issue);
 measure(p,issue||braceText(a.type)+'   '+offText(a),!!issue);
}
function commitBrace(a){
 const issue=braceIssue(a);if(issue){toast(issue,true);return}
 const list=supportList(braceTarget).slice(),moving=braceMoving>=0;
 const price=t=>t==='prop'?420:145;
 const cost=moving?Math.max(0,price(a.type)-price(list[braceMoving].type)):price(a.type);
 if(moving)list[braceMoving]=a;else list.push(a);
 changeSupports(list,cost,moving?'Tuki päivitetty':braceText(a.type)+' lisätty');
}
function placeBrace(g,p){
 if(g.anchor>=0&&!g.moved){grabAnchor(g.anchor);return}
 if(!studio&&braceMoving<0){
   const hit=hitTest(p).node;
   if(hit&&hit!==braceTarget){openBracing(hit);return}
 }
 if(!braceTarget){toast('Napsauta ensin pylvästä.');return}
 commitBrace(braceAt(p));
}
function drawBraces(){
 if(!braceTarget||!inSupports()&&mode!=='stay'||$('hud').classList.contains('off'))return;
 const list=supportList(braceTarget),p=to2(parts.get(braceTarget.id).root.position);
 pen.save();pen.globalAlpha=1;
 if(p){
   pen.lineWidth=1;pen.strokeStyle='#ffae57b5';pen.setLineDash([6,5]);
   for(const a of braceDraft?[...list,braceDraft]:list){
     const u=to2(basePt(a));if(!u)continue;
     pen.beginPath();pen.moveTo(p.x,p.y);pen.lineTo(u.x,u.y);pen.stroke();
   }
   pen.setLineDash([]);
 }
 list.forEach((a,i)=>{
   const q=to2(basePt(a));if(!q)return;
   pen.beginPath();pen.arc(q.x,q.y,11,0,2*PI);
   pen.strokeStyle='#272c28';pen.lineWidth=2;pen.fillStyle=i===braceMoving?'#ff8b38':'#fff4d9';pen.fill();pen.stroke();
   pen.font='bold 12px Segoe UI';pen.textAlign='center';pen.fillStyle='#242824';pen.fillText(String(i+1),q.x,q.y+4);
 });pen.restore();
}
function inSupports(){return !!studio&&!studio.photo&&studio.tab==='stay'}
