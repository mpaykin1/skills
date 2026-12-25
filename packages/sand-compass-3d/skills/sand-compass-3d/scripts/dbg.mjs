import {launch} from './browser.mjs';const b=await launch();
const p=await (await b.newContext({viewport:{width:900,height:520}})).newPage();const errs=[];p.on('console',m=>errs.push(m.type()+': '+m.text().slice(0,300)));p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.goto('file://'+process.argv[2]+'?qa');await p.waitForTimeout(2500);
console.log(await p.evaluate(process.argv[3]||'1'));console.log(errs.slice(0,15).join('\n'));await b.close();
