const fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
let page=read('src/base.html');
for(const part of ['world','land','realwood','realdata','realpoles','metalwork','components','poles','farms','illustrations','picking','cartography','scene','shafts','stays','network','erection','section','ui','bracing','workshop','technical','survey','instruments','studio','controls']){
 page=page.replace('/* '+part.toUpperCase()+' */',()=>read('src/'+part+'.js'));
}
page=page.replace('/* STYLE */',()=>read('src/finish.css'));
const three=read('vendor/three/three.min.js').replace(/<\/script/gi,'<\\/script');
const engine='<script>\n/*\n'+read('vendor/three/LICENSE')+'\n*/\n'+three+'\n</script>';
page=page.replace('<!-- ENGINE -->',()=>engine);
fs.writeFileSync(__dirname+'/index.html',page);

