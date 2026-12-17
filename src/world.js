// Select the seed before creating any terrain. Old saves use the original village.
const MAIN='linjamaa.sarkilahti.3'+(location.hash==='#studio'?'.draft':'');
const slotKey=i=>MAIN+(i?'.'+i:'');
const DEFAULT_SEED='Särkilahti';
const seedOf=value=>typeof value==='string'&&value.trim()?value.trim().normalize('NFC').slice(0,42):DEFAULT_SEED;
let slot=0,opening=null;
try{slot=Math.max(0,Math.min(parseInt(localStorage.getItem(MAIN+'.current'))||0,2))}catch{}
let SAVE=slotKey(slot);
function readSlot(i){
 try{const x=JSON.parse(localStorage.getItem(slotKey(i)));return x?.version===3&&x.nodes?.[0]?.kind==='source'&&Array.isArray(x.edges)?x:null}catch{return null}
}
const loadedGame=readSlot(slot);
const WORLD_SEED=seedOf(loadedGame?.seed);
function newSeed(){
 const x=crypto.getRandomValues(new Uint32Array(2));
 const a=['Koivu','Lampi','Metsä','Suo','Havu','Vaski','Mänty','Hiekka','Luoto','Kuusi','Tuuli','Salo'];
 const b=['niemi','harju','koski','lahti','järvi','kangas','pelto','rinne','mäki','kylä','ranta','suo'];
 return a[x[0]%a.length]+b[x[1]%b.length]+'-'+String((x[0]>>>8)%10000).padStart(4,'0');
}
