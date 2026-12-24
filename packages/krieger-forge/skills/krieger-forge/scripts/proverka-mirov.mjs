// Бот: 20 миров × 5 зон — проходимость (KForge.verify), треугольники, время сборки, переход к следующей зоне.
// Запуск из packages/krieger-forge/skills/krieger-forge: node scripts/proverka-mirov.mjs assets/kuznica-krigera.html (Playwright; CHROME=путь к chrome-headless-shell, если не стоит браузер Playwright)
import pw from 'playwright';const {chromium}=pw;
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:200,height:120}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file://'+(await import('node:path')).resolve(process.argv[2])+'?seed=5');await p.waitForTimeout(1500);
const ver=await p.evaluate(()=>{const r=[[],[],[],[],[]];for(let s=1;s<=20;s++)for(let z=0;z<5;z++){KForge.go(z,s*37+11);const v=KForge.verify(),st=KForge.stats();r[z].push([v.ok?1:0,st.tris,st.genMs,st.L])}return r.map(a=>({fails:a.filter(x=>!x[0]).length,maxT:Math.max(...a.map(x=>x[1])),avgT:Math.round(a.reduce((q,x)=>q+x[1],0)/a.length),maxMs:Math.max(...a.map(x=>x[2])),Lmin:Math.min(...a.map(x=>x[3])),Lmax:Math.max(...a.map(x=>x[3]))}))});
console.log(JSON.stringify(ver),errs.join('\n'));
// transition test with long wait
await p.evaluate(()=>KForge.go(0,5));const L=await p.evaluate(()=>KForge.stats().L);await p.evaluate(L=>KForge.tp(L-2.6),L);
for(let i=0;i<30;i++){await p.waitForTimeout(1000);const z=await p.evaluate(()=>KForge.zone);if(z!==0){console.log('switched after',i+1,'s to zone',z);break}}
await b.close();
