// Standalone game asset packer for the supplied GLB set. Positions stay Float32.
// Merge by material group only. Every source triangle and split normal is retained.
const fs=require('fs'),T=require('../vendor/three/three.min.js'),dir=process.argv[2]||__dirname+'/glb/';
const groups=new Map(),assets={},sockets={};
const sources=['kolmio_orsi_pylvas','kolmio_orsi_pylvas_kupari','kolmio_orsi_pylvas_kelo','posliinieristin_20kV','lasieristinketju','haruseristin','kulmaorsi','kulmarulla','katuvalaisin_tasolasi_100W_SON'];
for(const file of sources){
 const b=fs.readFileSync(dir+file+'.glb'),end=20+b.readUInt32LE(12),d=JSON.parse(b.toString('utf8',20,end));
 function read(i){
   const a=d.accessors[i],v=d.bufferViews[a.bufferView],A=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array})[a.componentType];
   if(v.byteStride||a.sparse)throw Error('Unsupported accessor in '+file);
   return new A(b.buffer,b.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='SCALAR'?1:3));
 }
 function visit(i,parent){
   const n=d.nodes[i],o=new T.Object3D(),name=n.name;
   if(n.rotation)o.quaternion.fromArray(n.rotation);
   if(n.translation)o.position.fromArray(n.translation);
   if(n.scale)o.scale.fromArray(n.scale);
   o.updateMatrix();
   const mat=o.matrix.premultiply(parent);
   for(const child of n.children||[])visit(child,mat);
   const pin=/^(?:Eristin_kiinnitys|Eristintappi_M20)_(vasen|ylä|oikea)$/.exec(name);
   const slot=pin&&['vasen','ylä','oikea'].indexOf(pin[1]);
   if(n.mesh==null){
     if(pin&&file===sources[0]){
       const p=new T.Vector3().setFromMatrixPosition(mat);p.y-=9.01;
       sockets[slot]=p.toArray();
     }
     return;
   }
   let key;
   if(file.startsWith('kolmio')){
     if(name.startsWith('Pylväs_puu'))key=file.endsWith('kelo')?'kelo':file.endsWith('kupari')?'cu':'pine';
     else if(file!==sources[0]||/kilpi|kilven/i.test(name))return;
     else if(/Hatun|hattu/.test(name))key='cap';
     else if(pin){
       key='pin'+slot;
       mat.setPosition(0,0,0);
     }else key='arm';
   }else if(file.startsWith('lasi')){
     // The second unit is a translated instance of the first.
     if(/_2$/.test(name))return;
     key=/^Lasilautanen/.test(name)?'disc':/^[Aa]lasilmukka|Sokka_ala/.test(name)?'bottom':/^[Yy]läsilmukka|Sokka_ylä/.test(name)?'ring':'metal';
   }else if(file==='kulmaorsi'){
     if(/Pylväs_puu|hattu|Hatun/i.test(name))return;
     key='elbow';
   }else if(file==='kulmarulla'){
     key=name==='Kumityyny'?'bumper':'roller';
   }else if(file.startsWith('katu')){
     key=/Tasolasi|Lamppu_SON/.test(name)?'lens':/Purkausputki/.test(name)?'arc':/Heijastin/.test(name)?'reflector':/tiiviste|kilpi/.test(name)?'seal':'housing';
   }else key=file.startsWith('pos')?'tp':'stay';
   const normalMatrix=new T.Matrix3().getNormalMatrix(mat);
   for(const p of d.meshes[n.mesh].primitives){
     const g=groups.get(key)||{chunks:[],count:0,index:[]};groups.set(key,g);
     const pos=read(p.attributes.POSITION),ns=read(p.attributes.NORMAL),idx=read(p.indices);
     const count=pos.length/3,buf=Buffer.alloc(16*count),vec=new T.Vector3(),nor=new T.Vector3();
     for(let j=0;j<count;j++){
       vec.fromArray(pos,j*3).applyMatrix4(mat);nor.fromArray(ns,j*3).applyNormalMatrix(normalMatrix);
       if(key==='arm')vec.y-=9.01;
       if(key==='stay')vec.y-=.09;
       if(key==='elbow'){vec.y-=10;vec.z+=.143}
       for(let k=0;k<3;k++){
         buf.writeFloatLE(vec.getComponent(k),j*16+k*4);
         buf.writeInt8(Math.round(nor.getComponent(k)*127),j*16+12+k);
       }
     }
     for(const index of idx)g.index.push(index+g.count);
     g.chunks.push(buf);g.count+=count;
   }
 }
 for(const i of d.scenes[d.scene||0].nodes)visit(i,new T.Matrix4());
}
for(const [key,g] of groups){
 const Index=g.count>65535?Uint32Array:Uint16Array;
 console.log(key,g.count,g.index.length/3);
 assets[key]=[Buffer.concat(g.chunks).toString('base64'),Buffer.from(Index.from(g.index).buffer).toString('base64'),Index.BYTES_PER_ELEMENT];
}
const extra={};
for(const k of ['elbow','roller','bumper','lens','arc','reflector','seal','housing']){
 if(!assets[k])throw Error('Missing '+k);
 extra[k]=assets[k];delete assets[k];
}
fs.writeFileSync(__dirname+'/../src/accessories.js','Object.assign(workshopData,'+JSON.stringify(extra)+');\n');
fs.writeFileSync(__dirname+'/../src/metalwork.js','const workshopData='+JSON.stringify(assets)+',armSockets='+JSON.stringify(sockets)+';\n');
