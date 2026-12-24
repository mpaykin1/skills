// Бот Кузницы: 20 миров × 5 зон — проходимость с трансформацией и дверями, треугольники, время сборки,
// двери (6 механизмов / 6 контуров / 7 узоров, без повторов в зоне), раскладки секторов без повтора подряд,
// запертая дверь держит, открытая пропускает, перестройка меняет коридор, бот сам играет 5 зон с боем.
// Запуск из packages/krieger-forge/skills/krieger-forge: node scripts/proverka-mirov.mjs assets/kuznica-krigera.html (Playwright; CHROME=путь к chrome-headless-shell, если не стоит браузер Playwright)
import pw from 'playwright';const {chromium}=pw;
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:480,height:270}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file://'+(await import('node:path')).resolve(process.argv[2])+'?seed=11');await p.waitForTimeout(2500);
const r=await p.evaluate(()=>{const K=KForge,res={zones:0,fail:[],maxTris:0,maxGen:0,doors:0,mech:new Set(),shape:new Set(),pat:new Set(),dupDoor:0,famRepeat:0,flat:0,fams:new Set(),noDoor:0};
 for(let w=1;w<=20;w++)for(let z=0;z<5;z++){K.go(z,w*7919%99991+1);res.zones++;const st=K.stats(),d=K.doors(),m=K.morphInfo();if(!K.verify().ok)res.fail.push([w,z]);
  res.maxTris=Math.max(res.maxTris,st.tris);res.maxGen=Math.max(res.maxGen,st.genMs);res.doors+=d.length;if(!d.length)res.noDoor++;const keys=new Set();
  for(const q of d){res.mech.add(q.mech);res.shape.add(q.shape);res.pat.add(q.pattern);const k=q.mech+'/'+q.shape;if(keys.has(k))res.dupDoor++;keys.add(k)}
  for(let i=1;i<m.fam.length;i++)if(m.fam[i]===m.fam[i-1])res.famRepeat++;m.fam.forEach(f=>res.fams.add(f));if(m.kx[1]-m.kx[0]<.05&&m.ky[1]-m.ky[0]<.05)res.flat++}
 K.go(0,777);K.god(true);K.clear();const d0=K.doors()[0];K.tp(d0.s-4);K.doorLock(0,true);const lock=K.walk(3);K.doorLock(0,false);const open=K.walk(5);
 const f1=K.morphInfo().fam.join();K.rebuild();const f2=K.morphInfo().fam.join();
 K.go(0,4242);K.auto(true);K.god(false);const sim=K.sim(420);
 return{...res,mech:res.mech.size,shape:res.shape.size,pat:res.pat.size,fams:res.fams.size,door:{at:d0.s,lock,open},rebuild:f1!==f2,sim}});
const ok=!r.fail.length&&r.maxTris<=150000&&r.mech===6&&r.shape===6&&r.pat===7&&!r.dupDoor&&!r.famRepeat&&!r.flat&&!r.noDoor&&r.door.lock<r.door.at&&r.door.open>r.door.at+2&&r.rebuild&&r.sim.zones>=5&&!r.sim.err&&r.sim.shots.every(v=>v>0)&&r.sim.seen.length===5;
console.log(JSON.stringify(r),errs.join('\n'));console.log(ok&&!errs.length?'PASS':'FAIL');await b.close();
