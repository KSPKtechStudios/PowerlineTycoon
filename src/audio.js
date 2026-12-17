// The soundtrack streams separately. Decode short effects once so a fresh
// attack never has to wait for an MP3 seek or a UI redraw.
const mixer=(()=>{
 const channels={music:['Taustamusiikki',9],click:['Painikkeet',13],tick:['Linjanveto',10]};
 const players={},levels={},prefix='linjamaa.audio.',clips={},voices={},gains={};
 let armed=false,drag=false,lastTick=-1000,muted=false,context=null,lastButton=null;
 const read=k=>{try{return localStorage.getItem(prefix+k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(prefix+k,String(v))}catch{}};
 muted=read('mute')==='1';
 for(const [id,[,start]] of Object.entries(channels)){
   const v=read(id);levels[id]=v!==null&&isFinite(+v)?clamp(+v,0,40):start;
   if(typeof Audio==='undefined')continue;
   const player=new Audio(gameMedia[id]);player.preload='auto';player.loop=id==='music';
   player.volume=muted?0:levels[id]/100;players[id]=player;
 }
 let decoder=null;
 // Pre-decode without opening a device. Connect gains only on a user gesture.
 try{if(window.OfflineAudioContext)decoder=new OfflineAudioContext(2,1,44100)}catch{}
 async function decode(id,engine){
   const raw=atob(gameMedia[id].split(',')[1]);
   const wave=await engine.decodeAudioData(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer);
   const tracks=Array.from({length:wave.numberOfChannels},(_,i)=>wave.getChannelData(i));
   const hz=wave.sampleRate;
   let first=wave.length,peak=0;
   for(const a of tracks)for(let j=0;j<a.length;j++){
     const v=Math.abs(a[j]);if(v>.001&&j<first)first=j;if(v>peak)peak=v;
   }
   if(!peak)return;
   first=Math.max(0,first-Math.round(hz*.004));
   const n=Math.round(hz*(id==='tick'?.32:.44)),out=engine.createBuffer(tracks.length,n,hz);
   for(const [k,a] of tracks.entries()){
     const b=out.getChannelData(k);
     for(let j=0;j<n&&j+first<a.length;j++)
       b[j]=a[j+first]*Math.min(4,.86/peak)*Math.min(1,(n-j-1)/(.02*hz));
   }
   clips[id]=out;
 }
 if(decoder)for(const id of ['click','tick'])decode(id,decoder).catch(()=>{});
 function stop(id){
   if(voices[id]){voices[id].stop();delete voices[id]}
   players[id]?.pause();
 }
 function play(id,loop=false){
   const p=players[id];
   if(muted||!levels[id]||document.hidden)return;
   if(clips[id]&&context?.state==='running'){
     stop(id);
     const node=context.createBufferSource();node.buffer=clips[id];node.loop=loop;
     node.connect(gains[id]);node.onended=()=>{node.disconnect();if(voices[id]===node)delete voices[id]};
     voices[id]=node;node.start();return;
   }
   if(!p||id==='music'&&!p.paused)return;
   if(id!=='music')p.currentTime=id==='click'?.092:.018;
   p.play()?.catch(e=>{if(e.name!=='AbortError')console.warn('Ääni',id,e.name)});
 }
 function sync(){
   for(const id in channels){
     const vol=muted?0:levels[id]/100;
     if(players[id])players[id].volume=vol;
     if(gains[id])gains[id].gain.setTargetAtTime(vol,context.currentTime,.012);
     if(!vol||document.hidden)stop(id);
   }
   if(armed)play('music');
   $('silence').innerHTML=icon(muted?'muted':'volume');
   $('silence').title=muted?'Ota äänet käyttöön':'Mykistä kaikki';
   $('silence').setAttribute('aria-pressed',String(muted));
   $('silence').setAttribute('aria-label',$('silence').title);
   if($('introSound')){
     $('introSound').textContent=muted?'Äänet pois':'Äänet päällä';
     $('introSound').setAttribute('aria-pressed',String(!muted));
   }
 }
 function toggle(){muted=!muted;write('mute',+muted);sync();if(!muted)play('click')}
 function arm(){
   if(!armed){
     armed=true;
     try{
       const C=window.AudioContext||window.webkitAudioContext;
       if(C){
         context=new C({latencyHint:'interactive'});
         for(const id of ['click','tick']){
           const gain=context.createGain();gain.connect(context.destination);
           gain.gain.value=muted?0:levels[id]/100;gains[id]=gain;
           if(!clips[id])decode(id,context).catch(()=>{});
         }
       }
     }catch{}
   }
   if(context&&context.state!=='running')context.resume().catch(()=>{});
   play('music');
 }
 const control=e=>e?.target?.closest?.('button,summary,select,input[type="checkbox"],input[type="radio"]');
 function press(b){if(b&&!b.disabled&&!['silence','introSound','testTick','testClick'].includes(b.id))play('click')}
 window.addEventListener('pointerdown',e=>{
   lastButton=e?.button===0?control(e):null;
   if(lastButton?.id!=='introSound')arm();
   press(lastButton);
 },true);
 window.addEventListener('keydown',e=>{if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)arm()},true);
 window.addEventListener('click',e=>{
   const b=control(e);if(!b)return;
   if(b.id!=='introSound')arm();
   if(b!==lastButton||e.detail===0)press(b);
   lastButton=null;
 },true);
 document.addEventListener?.('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{for(const id in channels)stop(id)});
 window.addEventListener('pageshow',sync);
 function step(now,active){
   if(active&&!voices.tick?.loop&&(!drag||now-lastTick>=320)){lastTick=now;play('tick',true)}
   if(!active&&drag)stop('tick');
   drag=active;
 }
 function panel(){
   return '<h3>Äänet</h3>'+Object.entries(channels).map(([id,[label]])=>studioSlider('level'+id,label,levels[id],0,40,1,' %')).join('')+
    '<div class="row"><button id="testClick" class="plain grow">Kokeile painiketta</button><button id="testTick" class="plain grow">Kokeile linjanvetoa</button></div><p>Yläpalkin kaiutin mykistää kaikki äänet.</p>';
 }
 function bind(){
   for(const id in channels){
     const key='level'+id;
     dial(key,v=>{levels[id]=v;write(id,v);if(muted&&v>0)toggle();else sync()},' %');
     if(id!=='music')$(key).onchange=()=>play(id);
   }
   $('testClick').onclick=()=>play('click');$('testTick').onclick=()=>play('tick');
 }
 return {step,panel,bind,sync,toggle,arm};
})();
