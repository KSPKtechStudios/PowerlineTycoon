// Run the game's own JS in Node. No window, browser or GPU.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../vendor/three/three.min.js');
const src=f=>fs.readFileSync(__dirname+(f==='logic-cases.js'?'/':'/../src/')+f,'utf8');
const readme=src('base.html');
const map=new Map(), controls=new Map();
const classList={add(){},remove(){},toggle(){},contains(){return false}};
function node(){
 const x={width:400,height:400,offsetWidth:310,clientWidth:420,clientHeight:410,children:[],dataset:{},style:{},hidden:false,classList,
  toDataURL(){return 'data:image/png;base64,TEST'},toBlob(fn){fn({})},setPointerCapture(id){this.pointer=id},hasPointerCapture(id){return this.pointer!=null&&this.pointer===id},releasePointerCapture(){this.pointer=null},appendChild(){},append(){},focus(){},click(){this.onclick?.()},close(){this.open=false},showModal(){this.open=true},insertAdjacentHTML(){},setAttribute(){},addEventListener(){},removeEventListener(){},querySelector(){return null},
  getContext(){return new Proxy({canvas:this,createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}},measureText(){return {width:50}},getImageData(a,b,w,h){return {data:new Uint8ClampedArray(4*w*h)}}},{get(o,k){return o[k]||(()=>{})}})},
  set innerHTML(text){this.html=String(text);register(this.html,this)},get innerHTML(){return this.html||''}};
 return x;
}
// Track controls from the base template and from the open panel, so tests
// exercise their actual click and change handlers as well as direct calls.
function register(html,owner){
 const removed=x=>{
   for(let p=x.parentNode;p;p=p.parentNode)if(p===owner)return true;
   return false;
 };
 for(const [key,items] of controls){
   const keep=items.filter(x=>!removed(x));
   if(keep.length)controls.set(key,keep);else controls.delete(key);
 }
 for(const [id,x] of map)if(removed(x))map.delete(id);
 for(const m of html.matchAll(/<\w+ [^>]*>/g)){
   const tag=m[0],id=tag.match(/ id="([\w-]+)"/)?.[1];
   const k=tag.match(/ data-(snap|mode|survey|group|model|variant|v)="([^"]+)"/);
   if(!id&&!k)continue;
   const x=node();x.id=id;x.hidden=tag.includes(' hidden');x.checked=tag.includes(' checked');x.parentNode=owner;
   if(id)map.set(id,x);
   if(k){
     x.dataset[k[1]]=k[2];
     const key='[data-'+k[1]+']';
     if(!controls.has(key))controls.set(key,[]);
     controls.get(key).push(x);
   }
 }
}
register(readme.split("'use strict';")[0],node());
const document={getElementById(id){return map.get(id)||null},querySelectorAll(k){return controls.get(k)||[]},createElement:node,hasFocus(){return true}};
const storage=new Map();
const events={},audioTracks=[];
class Audio{
 constructor(src){this.src=src;this.playCount=0;this.paused=true;audioTracks.push(this)}
 play(){this.playCount++;this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
const mock={Audio,audioTracks,events,Path2D:class{moveTo(){}lineTo(){}},console,assert,performance,crypto,URL:{createObjectURL(){return "blob:test"}},document,atob,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},location:{hash:''},ResizeObserver:class{observe(){}disconnect(){}},devicePixelRatio:1,innerWidth:1280,innerHeight:665,addEventListener(key,fn){(events[key]??=[]).push(fn)},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},THREE};
mock.window=mock;
THREE.WebGLRenderer=class{
 shadowMap={};passes=0;autoClear=true;
 constructor(opts){this.domElement=opts.canvas||node()}
 setPixelRatio(){} setSize(w,h){this.domElement.width=w;this.domElement.height=h}
 setRenderTarget(t){this.target=t}
 render(){this.passes++}
};
THREE.TextureLoader=class{load(){return new THREE.Texture()}};
let code=readme.split("'use strict';")[1].split('</script>')[0];
code=code.replace(/\/\* (\w+) \*\//g,(_,name)=>src(name.toLowerCase()+'.js'));
const test=src('logic-cases.js');
code=code.replace(/\}\)\(\);\s*$/,()=>test+'\n})();');
try{new vm.Script(code,{filename:'game-modules.js'}).runInNewContext(mock,{timeout:100000})}catch(e){console.error(String(e.stack).split('\n').map(l=>l.slice(0,250)).slice(0,12).join('\n'));process.exitCode=1}
