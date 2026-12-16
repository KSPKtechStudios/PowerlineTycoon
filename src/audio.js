// Browser playback starts only after an interaction. Reuse one voice per sound.
const mixer=(()=>{
 const channels={music:['Taustamusiikki',10],click:['Painikkeet',13],tick:['Linjanveto',7]};
 const players={},levels={},prefix='linjamaa.audio.';
 let armed=false,drag=false,lastTick=-1000,muted=false;
 try{muted=localStorage.getItem(prefix+'mute')==='1'}catch{}
 for(const [id,[,start]] of Object.entries(channels)){
   levels[id]=start;
   try{const v=localStorage.getItem(prefix+id);if(v!==null&&isFinite(+v))levels[id]=clamp(+v,0,40);
     if(id!=='music'&&v===null&&localStorage.getItem('linjamaa.sound')==='off')levels[id]=0}catch{}
   if(typeof Audio==='undefined')continue;
   const player=new Audio(gameMedia[id]);player.preload='auto';player.loop=id==='music';
   player.volume=levels[id]/100;players[id]=player;
 }
 function play(id){
   const p=players[id];
   if(muted||!levels[id]||!p||document.hidden)return;
   if(id!=='music')p.currentTime=0;
   else if(!p.paused)return;
   p.play()?.catch(()=>{});
 }
 function sync(){
   for(const [k,p] of Object.entries(players)){
     p.volume=muted?0:levels[k]/100;
     if(!p.volume||document.hidden)p.pause();
   }
   if(armed)play('music');
   $('silence').innerHTML=icon(muted?'muted':'volume');
   $('silence').title=muted?'Ota äänet käyttöön':'Mykistä kaikki';
   $('silence').setAttribute('aria-pressed',String(muted));
 }
 function toggle(){
   muted=!muted;try{localStorage.setItem(prefix+'mute',muted?'1':'0')}catch{}
   sync();if(!muted)play('click');
 }
 function arm(){armed=true;play('music')}
 window.addEventListener('pointerdown',arm,true);
 window.addEventListener('keydown',arm,true);
 window.addEventListener('click',e=>{
   const b=e.target.closest?.('button,summary');
   if(b&&!b.disabled&&b.id!=='silence')play('click');
 },true);
 document.addEventListener?.('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{for(const p of Object.values(players))p.pause()});
 function step(now,active){
   if(active&&(!drag||now-lastTick>=390)){lastTick=now;play('tick')}
   if(!active&&drag)players.tick?.pause();
   drag=active;
 }
 function panel(){
   return '<h3>Äänet</h3>'+Object.entries(channels).map(([id,[label]])=>studioSlider('level'+id,label,levels[id],0,40,1,' %')).join('')+
    '<p>Yläpalkin kaiutin mykistää kaikki äänet.</p>';
 }
 function bind(){
   for(const id in channels){
     const key='level'+id;
     dial(key,v=>{
       levels[id]=v;try{localStorage.setItem(prefix+id,v)}catch{}
       if(muted&&v>0)toggle();else sync();
     },' %');
     if(id!=='music')$(key).onchange=()=>play(id);
   }
 }
 return {step,panel,bind,sync,toggle};
})();
