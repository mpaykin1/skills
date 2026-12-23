// Собирает полигон в один файл: node scripts/build_polygon.mjs выход.html   (нужны: npm i three esbuild)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createRequire} from 'node:module';
const A=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets'),req=createRequire(path.join(process.cwd(),'x.js')),out=process.argv[2]??'polygon.html';
const {build,transform}=await import(pathToFileURL(req.resolve('esbuild')).href).then(m=>m.default??m);const R=f=>fs.readFileSync(path.join(A,f),'utf8');
const code=(R('life-core.js')+R('life-three.js')).replace(/if \(typeof module[^\n]*/g,'')+R('polygon.src.js');
const b=await build({stdin:{contents:code,resolveDir:process.cwd(),loader:'js'},bundle:true,minify:true,format:'iife',write:false,target:'es2020',legalComments:'inline'});
const js=b.outputFiles[0].text.replace(/<\/script/g,'<\\/script');fs.writeFileSync(out,R('polygon.html').replace('/*APP*/',()=>js));
const own=(await transform(R('life-core.js')+R('life-three.js'),{minify:true})).code.length;console.log(`${out}: ${(fs.statSync(out).size/1024).toFixed(0)} КБ · сам скилл добавляет игре ${(own/1024).toFixed(0)} КБ`);
