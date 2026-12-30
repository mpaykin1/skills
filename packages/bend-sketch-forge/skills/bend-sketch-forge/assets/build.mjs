// сборка демо в один файл: node build.mjs [выход.html]
import fs from 'fs';import path from 'path';
const D=path.dirname(new URL(import.meta.url).pathname),src=f=>fs.readFileSync(path.join(D,'src',f),'utf8');
const uri=(f,t)=>'data:'+t+';base64,'+fs.readFileSync(path.join(D,'src',f)).toString('base64');
const js=['gl.js','shaders.js','app.js','image.js','export.js','rig.js','ui.js'].map(src).join('\n');
const bundle=`(()=>{'use strict';\nconst ASSET_GUIDE=${JSON.stringify(uri('guide.webp','image/webp'))},ASSET_SAMPLE=${JSON.stringify(uri('sample.webp','image/webp'))},ASSET_CREATURE=${JSON.stringify(uri('creature.webp','image/webp'))};\n${js}\n})();`;
const out=process.argv[2]||path.join(D,'bend-sketch.html');
fs.writeFileSync(out,src('index.html').replace('/*BUNDLE*/',()=>bundle));
console.log(out,(fs.statSync(out).size/1024).toFixed(1)+' КБ');
