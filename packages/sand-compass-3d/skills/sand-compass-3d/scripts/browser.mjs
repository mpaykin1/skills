// Браузер для ботов. Сначала обычный Playwright; если его браузеры не скачаны (закрыт cdn.playwright.dev) —
// бесплатный Chromium из npm: `npm i @sparticuz/chromium@138` (MIT, WebGL2 через SwiftShader). WebKit так не достать.
import {createRequire} from 'module';import {execSync} from 'child_process';
export function playwright(){const roots=[process.cwd()+'/',import.meta.url];try{roots.push(execSync('npm root -g').toString().trim()+'/x.js')}catch{}
 for(const r of roots){try{return createRequire(r)('playwright')}catch{}}throw new Error('Нет Playwright: npm i -g playwright')}
export async function launch(kind='chromium'){const pw=playwright();try{return await pw[kind].launch()}catch(e){if(kind!=='chromium')throw e}
 let c;for(const p of [process.env.SPARTICUZ,'@sparticuz/chromium','/tmp/chr/node_modules/@sparticuz/chromium/build/esm/index.js','/tmp/chr/node_modules/@sparticuz/chromium'].filter(Boolean)){try{c=(await import(p)).default;break}catch{try{c=createRequire(import.meta.url)(p);break}catch{}}}
 if(!c)throw new Error('Нет браузера. Поставить: npm i @sparticuz/chromium@138 (и указать SPARTICUZ=путь к build/esm/index.js)');
 return pw.chromium.launch({executablePath:await c.executablePath(),args:c.args.filter(a=>!a.startsWith('--headless')&&a!=='--single-process'),headless:true})}
