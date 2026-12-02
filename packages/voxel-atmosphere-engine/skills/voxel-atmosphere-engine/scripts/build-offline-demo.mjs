import {readFileSync as read,writeFileSync as write,cpSync as copy,mkdirSync as mkdir,readdirSync} from 'node:fs';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
const source='examples/playable', target='offline-src';
mkdir(target,{recursive:true});copy(source,target,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const assets=['moon_gate_pixelorama_animated.glb','moon_gate.glb','moon_crystals_pixelorama_animated.glb','moon_crystals.glb','night_forest.glb','optimized/manifest.json','pixelorama/palette.json','pixelorama/sprite_sheet.json','pixelorama/sprite_sheet.png','pixelorama/sprite_sheet.webp'];
const mime={glb:'model/gltf-binary',json:'application/json',png:'image/png',webp:'image/webp'};
const data={}, manifest={};
for(const name of assets){
 const bytes=read(source+'/assets/'+name);
 const key='./assets/'+name;
 data[key]='data:'+mime[name.split('.').pop()]+';base64,'+bytes.toString('base64');
 manifest[key]={bytes:bytes.length,sha256:sha(bytes)};
}
write(target+'/embedded-assets.js','const assets='+JSON.stringify(data)+';\nexport function assetUrl(url){if(!url.startsWith("./assets/"))return url;if(!Object.hasOwn(assets,url))throw new Error("Missing embedded asset: "+url);return assets[url];}\n');
function edit(rel,f){const p=target+'/'+rel,v=read(p,'utf8'),n=f(v);if(n===v)throw Error('No transformation: '+rel);write(p,n);}
function once(v,from,to){if(v.split(from).length!==2)throw Error('Source drift: '+from);return v.replace(from,to);}
edit('game.js',v=>once(v,"const host=document",`import {assetUrl} from './embedded-assets.js';
THREE.DefaultLoadingManager.setURLModifier(assetUrl);
const host=document`));
edit('fx/asset-loader.js',v=>`import {assetUrl} from '../embedded-assets.js';\n`+once(v,"fetch('./assets/optimized/manifest.json')","fetch(assetUrl('./assets/optimized/manifest.json'))"));
edit('fx/pixelorama.js',v=>`import {assetUrl} from '../embedded-assets.js';\n`+once(v,"fetch(base+'sprite_sheet.json')","fetch(assetUrl(base+'sprite_sheet.json'))"));
edit('fx/quarks-vfx.js',v=>`import {assetUrl} from '../embedded-assets.js';\n`+
 once(once(v,v.slice(v.indexOf('const QUARKS_SOURCES'),v.indexOf('export async function createQuarksVFX')),`async function resolveQuarks(){
 const mod=await import('three.quarks');
 const Q=mod.default?.ParticleSystem ? mod.default : mod;
 if(!Q.BatchedRenderer||!Q.ParticleSystem||!Q.ConstantValue||!Q.IntervalValue||!Q.ConstantColor)throw Error('Embedded Quarks API unavailable');
 return Q;
}
`),"fetch('./assets/pixelorama/palette.json')","fetch(assetUrl('./assets/pixelorama/palette.json'))"));
edit('fx/rapier-physics.js',v=>once(v,v.slice(v.indexOf('const SOURCES'),v.indexOf('export async function createRapierPhysics')),`async function loadRapier(){
 const mod=await import('@dimforge/rapier3d-compat');
 const R=mod.default?.World ? mod.default : mod;
 if(!R.World||!R.RigidBodyDesc||!R.ColliderDesc)throw Error('Embedded Rapier API unavailable');
 await R.init();
 return R;
}
`));
edit('fx/recast-living-world.js',v=>{
 v=v.replace(/^const (API_PATHS|GENERATOR_PATHS)=.*;\n/gm,'');
 return once(v,v.slice(v.indexOf('async function loadUpstream()'),v.indexOf('// These look like')),`async function loadUpstream(){
 const [core,gen]=await Promise.all([import('@recast-navigation/core'),import('@recast-navigation/generators')]);
 if(!core.init||!core.NavMeshQuery||!core.Crowd||!gen.generateSoloNavMesh)throw Error('Embedded Recast API unavailable');
 await core.init();
 return {core,gen};
}
\n`);
});
const runtime=['three','postprocessing','meshoptimizer','three.quarks','quarks.core','@dimforge/rapier3d-compat','@recast-navigation/core','@recast-navigation/generators','@recast-navigation/wasm'];
const versions={},notices=[];
for(const name of runtime){
 const n='node_modules/'+name;
 versions[name]=JSON.parse(read(n+'/package.json','utf8')).version;
 const license=readdirSync(n).find(x=>/^license(?:\.md)?$/i.test(x));
 if(!license)throw Error('Missing license: '+name);
 notices.push(name+' '+versions[name]+'\n'+read(n+'/'+license,'utf8'));
}
const diagnostic=process.argv.includes('--diagnostic');
if(diagnostic)edit('game.js',v=>once(v,' if (fxPipeline && fxMode',` if(window.__lockCamera){
   camera.position.fromArray(window.__lockCamera.p);
   camera.quaternion.fromArray(window.__lockCamera.q);
 }
 window.__sample={camera:{p:camera.position.toArray(),q:camera.quaternion.toArray()},
 hero:hero.position.toArray(), elapsed, quirks:!!quarks, pixel:!!pixelArt, post:!!fxPipeline,
 npc:scene.children.filter(o=>o.name.startsWith('Forest inhabitant ')).map(o=>[o.name,o.position.toArray()]),
 clips:relicMixers.map(o=>o.time)};
 if (fxPipeline && fxMode`));
const result=await build({entryPoints:[target+'/game.js'],bundle:true,minify:true,write:false,format:'iife',platform:'browser',target:['es2022'],legalComments:'inline',logLevel:'warning'});
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
let html=read(source+'/index.html','utf8').replace(/<script type="importmap">[\s\S]*?<\/script>/,'');
html=once(html,'<link rel="stylesheet" href="style.css"/>','<style>'+read(source+'/style.css','utf8')+'</style>');
const safe=notices.join('\n\n').replace(/--/g,'—');
html=once(html,'<script type="module" src="game.js"></script>',`<!-- Bundled third-party notices\n${safe}\n--><script>${js}</script>`);
for(const [code,label,glyph] of [['Space','Прыжок','⤒'],['KeyJ','Удар','✦'],['KeyC','Присесть','⤓']]){
 const re=new RegExp('(<button data-key="'+code+'" class="[^"]+")>[^<]+</button>');
 if(!re.test(html))throw Error('Missing control: '+code);
 html=html.replace(re,'$1 aria-label="'+label+'">'+glyph+'</button>');
}
write(diagnostic?'DIAGNOSTIC-DO-NOT-PUBLISH.html':'Embergrove.html',html);
if(!diagnostic)write('OFFLINE-SOURCES.json',JSON.stringify({source:'voxel-atmosphere-engine@0.10.5 examples/playable',versions,assets:manifest,html:{bytes:Buffer.byteLength(html),sha256:sha(html)}},null,2)+'\n');
