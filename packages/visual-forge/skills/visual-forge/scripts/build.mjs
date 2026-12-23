#!/usr/bin/env node
// Сборка одного автономного HTML: node scripts/build.mjs страница.html итог.html [--three файл|none] [--only light,models,...] [--models sedan-old,spruce-1|all|none]
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const A=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets'),arg=process.argv.slice(2),opt=n=>{const i=arg.indexOf('--'+n);return i<0?null:arg.splice(i,2)[1];};
const three=opt('three'),only=opt('only')?.split(','),models=opt('models')||'all',[page,out]=arg;if(!page||!out){console.error('Нужно: страница.html итог.html');process.exit(1);}
// имя части → файлы; зависимости добавляются сами
const parts={light:['src/10-light.js'],materials:['src/20-materials.js'],kit:['src/30-kit.js'],models:['src/40-models.js'],hero:['src/50-hero.js'],creatures:['src/50-creatures.js'],combat:['src/60-combat.js'],weather:['src/70-weather.js'],afterlight:['afterlight-lib.js','src/80-halls.js'],corridors:['corridors.js'],recipes:['src/90-recipes.js'],export:['src/95-export.js']};
const need={materials:['light'],kit:['materials'],models:['kit'],hero:['materials'],creatures:['kit'],combat:['kit'],weather:['light'],afterlight:['light'],corridors:['afterlight'],recipes:['kit'],export:['materials']};
const want=new Set(),add=p=>{if(!parts[p])throw Error('Нет части '+p+'. Есть: '+Object.keys(parts).join(', '));for(const q of need[p]||[])add(q);want.add(p);};(only||Object.keys(parts)).forEach(add);if(want.has('weather')&&models!=='none')add('models');
const files=['src/00-core.js',...Object.keys(parts).filter(p=>want.has(p)).flatMap(p=>parts[p])],safe=s=>s.replace(/<\/script/gi,'<\\/script'),read=f=>fs.readFileSync(path.join(A,f),'utf8');
const data={},put=f=>data[f]=fs.readFileSync(path.join(A,'data',f)).toString('base64');let cat=JSON.parse(read('data/models.json'));
if(want.has('models')&&models!=='none'){const ids=models==='all'?Object.keys(cat).filter(x=>x!=='terrain-road'):models.split(',');for(const i of ids){if(!cat[i])throw Error('Нет модели '+i);put('m_'+i+'.bin.gz');}cat=Object.fromEntries(ids.map(i=>[i,cat[i]]));}else if(want.has('models'))cat={};
if(want.has('models'))data['models.json']=Buffer.from(JSON.stringify(cat)).toString('base64');if(want.has('hero'))put('stranger.bin.gz');if(want.has('combat'))put('weapon-stack.webp');
const T=three==='none'?'':`<script>/* three.js, MIT */${safe(fs.readFileSync(three||path.join(A,'vendor/three.iife.js'),'utf8'))}</script>\n`,sizes=[],js=files.map(f=>{const s=read(f);sizes.push([f,s.length]);return s;}).join('\n;\n');
const block=`${T}<script>\n${safe(js)}\n;VF.files=${JSON.stringify(data)};\n</script>`,src=fs.readFileSync(page,'utf8');if(!src.includes('<!--VISUAL-FORGE-->'))throw Error('В странице нужна метка <!--VISUAL-FORGE-->');
fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,src.replace('<!--VISUAL-FORGE-->',()=>block));const kb=n=>Math.round(n/1024)+' КБ';for(const [f,n] of sizes)console.log(f.padEnd(28),kb(n));console.log('данные'.padEnd(28),kb(JSON.stringify(data).length));console.log('Three.js'.padEnd(28),kb(T.length));console.log('ИТОГО'.padEnd(28),kb(fs.statSync(out).size));
