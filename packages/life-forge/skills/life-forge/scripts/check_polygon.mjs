// Проверка слоя Three.js на полигоне: node scripts/check_polygon.mjs polygon.html
import {createRequire} from 'node:module';import path from 'node:path';import {execSync} from 'node:child_process';
let br;for(const b of [process.cwd(),execSync('npm root -g').toString().trim()]){try{br=await createRequire(path.resolve(b,'x.js'))('playwright').chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});break;}catch{}}
if(!br){console.log('Нужен playwright с chromium');process.exit(2);}
const p=await br.newPage({viewport:{width:320,height:480}}),er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text().slice(0,300)));
await p.addInitScript(()=>{window.requestAnimationFrame=()=>0;});await p.goto('file://'+path.resolve(process.argv[2]??'polygon.html'));await p.waitForTimeout(1200);
const R=await p.evaluate(()=>{const Q=window.__life,o=[],ok=(c,n,v='')=>o.push([!!c,n,v]);const real=Q.renderer.render;Q.step(.03);Q.renderer.render=()=>{};const run=n=>{for(let i=0;i<n;i++)Q.step(1/30);};
 const snap=()=>{let h=0;const s=[];Q.life.root.parent.traverse(m=>{if(m===Q.life.root||m.parent===Q.life.root||!m.isMesh||Q.folk.some(f=>f.g===m.parent||f.b===m.parent)||m.parent===Q.hero.b||m.parent===Q.hero.g)return;s.push(m.geometry.uuid,...m.matrixWorld.elements.map(v=>v.toFixed(4)));if(m.isInstancedMesh){let q=0;for(const v of m.instanceMatrix.array)q=(q*31+Math.round(v*1e3))|0;s.push(q);}});return s.join();};
 run(5);Q.flip(false);run(40);const a=snap();Q.flip(true);run(90);const alive=snap();Q.flip(false);run(40);const b=snap();ok(a===b,'выключение возвращает игру как была');ok(a!==alive,'включение меняет сцену');Q.flip(true);
 const f0=Q.birds.flown;for(const g of Q.birds.groups){Q.hero.x=g.x;Q.hero.z=g.z+1;run(40);}ok(Q.birds.flown>f0,'птицы взлетают от героя',Q.birds.flown-f0);
 for(let k=0;k<6;k++){const m=Q.mice.list[k%5];Q.hero.x=m.x;Q.hero.z=m.z;run(25);}ok(Q.mice.fled>0,'мыши убегают',Q.mice.fled);run(1800);
 ok(Q.mice.list.concat(Q.liz.list).every(m=>Number.isFinite(m.x+m.z+m.y)&&Math.hypot(m.x,m.z)<60),'зверьки не потерялись за минуту');ok(Q.folk.every(f=>Number.isFinite(f.x+f.z)&&Math.abs(f.x)<9),'прохожие на месте');
 const n0=Q.renderer.info.memory.geometries;for(let i=0;i<6;i++){Q.flip(false);run(3);Q.flip(true);run(3);}ok(Q.renderer.info.memory.geometries===n0,'переключение не копит память');Q.renderer.render=real;Q.step(.03);const s=Q.stats();ok(s.draws<=16,'слой жизни дёшев',s.draws+' отрисовок');return o;});
await br.close();let bad=er.length;for(const [c,n,v] of R){if(!c)bad++;console.log(c?'PASS':'FAIL',n,v);}if(er.length)console.log('ошибки:',er.slice(0,3));console.log(bad?'ИТОГ: FAIL':'ИТОГ: PASS');process.exit(bad?1:0);
