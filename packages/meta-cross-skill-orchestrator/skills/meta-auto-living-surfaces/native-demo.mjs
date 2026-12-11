import {readFileSync,writeFileSync} from 'node:fs';
import {compileMaterialRoutes,profiles} from './auto-surfaces.mjs';
const original=readFileSync(process.argv[2],'utf8');
const materials=[{id:1,name:'Ocean water'},{id:2,name:'Dry rock'},{id:3,name:'Grass'},{id:4,name:'Lava'},{id:5,name:'Ice'},{id:6,name:'Crystal'},{id:7,name:'Sand dune'},{id:8,name:'Wood'},{id:9,name:'Tree foliage'},{id:10,name:'Sail'},{id:11,name:'Flag'},{id:12,name:'Metal'},{id:13,name:'Flame'},{id:14,name:'Portal'},{id:15,name:'Rune'},{id:16,name:'Spider web'},{id:17,name:'Bioluminescent plant'},{id:18,name:'Reeds'},{id:19,name:'Snow ground'},{id:20,name:'Molten metal'},{id:21,name:'Wet rock'},{id:22,name:'Waterfall'},{id:23,name:'Magic barrier'},{id:24,name:'Wood beams'},{id:25,name:'Crystal metal'},{id:26,name:'Terrain'}];
// Embed the actual classifier rather than a precomputed hand-written mapping.
const src=readFileSync(new URL('./auto-surfaces.mjs',import.meta.url),'utf8').replace(/^import[^\n]+\n/,'').replace(/^export /gm,'');
let html=original.replace("const canvas=document.querySelector('#c')",src+'\nconst materialRegistry='+JSON.stringify(materials)+';\nconst nativeRoute=compileMaterialRoutes(materialRegistry);\nconst autoSurfaceGLSL=nativeRoute.glsl;\nconst canvas=document.querySelector(\'#c\')');
html=html.replace('${livingSurfacesGLSL}\n// WebGL2','${livingSurfacesGLSL}\n${autoSurfaceGLSL}\n// WebGL2');
const start=html.indexOf('const fs=`'),end=html.indexOf('const sv=`',start);if(start<0||end<0)throw Error('missing fragment shader');let fs=html.slice(start,end);
const replace=(a,b)=>{if(!fs.includes(a))throw Error('missing branch '+a);fs=fs.replace(a,b);};
const r=(p)=>`autoSurfaceProfile(mat)==${profiles[p].index}`;
replace('if(mat==1){N=',`if(${r('water')}){N=`);
replace('if(mat==21){col+=',`if(${r('wet')}){col+=`);
replace('if(mat==4||mat==20){',`if(${r('lava')}){`);
replace('if(mat==5||mat==6){',`if(${r('ice')}||(${r('crystal')}&&mat==6)){`);
replace('if(mat==7){float wind=',`if(${r('sand')}){float wind=`);
replace('if(mat==12||mat==25){',`if(${r('metal')}||(${r('crystal')}&&mat==25)){`);
replace('if(mat==13){float heat=',`if(${r('fire')}){float heat=`);
replace('if(mat==14||mat==23){',`if(${r('portal')}){`);
replace('if(mat==15){float pulse=',`if(${r('rune')}){float pulse=`);
replace('col+=vec3(.08,.72,.67)*pulse;','col+=vec3(.08,.72,.67)*pulse*(.88+.12*lsEmission(q,t,vec2(.03,.04),.65));');
replace('if(mat==17){col+=',`if(${r('crystal')}&&mat==17){col+=`);
replace('if(mat==22){float streak=',`if(${r('waterfall')}){float streak=`);
html=html.slice(0,start)+fs+html.slice(end);
writeFileSync(process.argv[3],html);
console.log(JSON.stringify({types:materials.length,eligible:nativeRouteCount(),profiles:compileMaterialRoutes(materials).results.filter(x=>x.status==='eligible').map(x=>[x.id,x.profile.id])}));
function nativeRouteCount(){return compileMaterialRoutes(materials).results.filter(x=>x.status==='eligible').length;}
