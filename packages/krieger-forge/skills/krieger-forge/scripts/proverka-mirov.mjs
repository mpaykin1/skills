// Бот Кузницы: 20 миров × 5 зон — проходимость с трансформацией и дверями, треугольники, время сборки,
// двери (6 механизмов / 6 контуров / 7 узоров, без повторов в зоне), раскладки секторов без повтора подряд,
// запертая дверь держит, открытая пропускает, перестройка меняет коридор, бот сам играет 5 зон с боем;
// v0.4: все 8 видов оружия стреляют, перезарядка и перегрев работают, у всех 5 существ двигаются кости, ноги шагуна на полу.
// v0.5: 8 миров × 4 зоны по эскизам проходимы; 14 сочетаний тело/передвижение/атака/выход живут без ошибок и с конечными координатами; кровь и отрыв частей.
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
 // оружие: все 8 стреляют, магазины перезаряжаются, Дуга перегревается
 const W=[];for(let i=0;i<8;i++){K.go(2,777);K.god(true);K.auto(false);K.clearM();K.wpn(i);K.simW(.5);const s0=K.cb().shots[i];K.trig(true);let rl=0,ov=0;
  for(let t=0;t<16;t++){K.auto(false);K.simW(.5);const w=K.wst()[i];if(w.rl>0)rl=1;if(w.ov>0)ov=1}K.trig(false);W.push({i,shots:+(K.cb().shots[i]-s0).toFixed(1),rl,ov})}
 // существа: все кости двигаются со временем, ноги шагуна на полу
 const A=[];for(let sp=0;sp<5;sp++){K.go(3,777);K.clearM();K.show(sp,6,0,null,0,.6);const a=K.pose6()[0].b.slice();K.simW(.4);const c=K.pose6()[0];let d=0;for(let j=0;j<a.length;j++)d+=Math.abs(a[j]-c.b[j]);A.push({sp,bones:a.length/12,d:+d.toFixed(2),feet:c.feet})}
 // v0.5: зоны по эскизам и твари
 const Z5={fail:[],tris:0};for(let w=1;w<=8;w++)for(let z=5;z<9;z++){K.go(z,w*7919%99991+1);if(!K.verify().ok)Z5.fail.push([w,z]);Z5.tris=Math.max(Z5.tris,K.stats().tris)}
 const MV=['fly','wall','wire','swim','hop','dark','hatch'],AT=['acid','tent','deb','hum','ram','swarm','hand'],EM=['fan','wall','ceil','floor','window','pool','machine','hatch'],T9=[];
 for(let i=0;i<14;i++){K.go(5+(i%4),500+i);K.god(true);K.auto(false);K.clearM();K.tp(25);const r=K.spawn9({f:5+(i%5),mv:MV[i%7],atk:AT[(i*3)%7],em:EM[(i*5)%8],ds:5,hp:40});K.simW(6);const s=K.s9()[0]||{};T9.push({...r,ph:s.ph,ok:!!(s.p&&s.p.every(Number.isFinite))})}
 K.go(6,777);K.god(true);K.auto(false);K.clearM();K.tp(30);K.spawn9({f:7,mv:'hatch',atk:'bite',em:'hatch',ds:4,hp:60});K.simW(1.6);const cut=K.hit9(30,3);K.simW(.4);const gore=K.g9();
 const G=K.gen();
 return{...res,z5:Z5,t9:T9,gore,cut,weapons:W,creatures:A,gen:G.mode,mech:res.mech.size,shape:res.shape.size,pat:res.pat.size,fams:res.fams.size,door:{at:d0.s,lock,open},rebuild:f1!==f2,sim}});
const wOk=r.weapons.every(w=>w.shots>0&&(w.i===2?w.ov:w.rl)),cOk=r.creatures.every(c=>c.d>.05&&(!c.feet||c.feet.some(y=>y!==null&&Math.abs(y)<.05)));
const v5=!r.z5.fail.length&&r.z5.tris<=150000&&r.t9.every(t=>t.ok&&t.ph==='go')&&r.gore.bld>20&&r.gore.loose>0&&r.cut>=100;
const ok=v5&&wOk&&cOk&&!r.fail.length&&r.maxTris<=150000&&r.mech===6&&r.shape===6&&r.pat===7&&!r.dupDoor&&!r.famRepeat&&!r.flat&&!r.noDoor&&r.door.lock<r.door.at&&r.door.open>r.door.at+2&&r.rebuild&&r.sim.zones>=5&&!r.sim.err&&r.sim.shots.every(v=>v>0)&&r.sim.seen.length>=5;
console.log(JSON.stringify(r),errs.join('\n'));console.log(ok&&!errs.length?'PASS':'FAIL');await b.close();
