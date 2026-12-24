// node scripts/check_giganty.mjs игра.html — проверка собранной игры «Winter Noir: Giants» в Chromium:
//   78 умений боя по одному (тот же код, что в scripts/check_igra.py) + 15 умений «Бесконечных ночей» и Кузницы форм.
// Нужно: npm i puppeteer-core@23.11.1 и Chromium/Chrome (путь в CHROME, например chrome-headless-shell от @puppeteer/browsers).
// Итог: «ИТОГ: PASS» — все умения работают и в консоли 0 ошибок.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
// puppeteer-core ищется рядом со скриптом или в текущей папке (npm i там)
let pm; try { pm = await import('puppeteer-core') } catch (_) { pm = await import(pathToFileURL(createRequire(path.join(process.cwd(), 'x.js')).resolve('puppeteer-core')).href) }
const puppeteer = pm.default || pm;
const src = path.resolve(process.argv[2] || 'giganty.html'), exe = process.env.CHROME;
if (!exe) { console.log('укажите путь к Chromium в CHROME'); process.exit(2) }
const py = fs.readFileSync(path.resolve(import.meta.dirname, 'check_igra.py'), 'utf8'), a = py.indexOf('SK=r"""') + 7, SK = py.slice(a, py.indexOf('"""', a));
// копия с крючками: видны игра, движок и слой текстур/форм
let s = fs.readFileSync(src, 'utf8'); const hook = '// новая ночь: меняются только овраг и деревья';
if (s.split(hook).length !== 2) { console.log('нет места для крючков'); process.exit(2) }
s = s.replace(hook, "window.__GM=GM;window.__CFg=ChasmForge;" + (s.includes('const TXL=') ? 'window.__TXL=TXL;' : '') + '\n' + hook);
const tmp = path.join(os.tmpdir(), 'check-giganty-' + process.pid + '.html'); fs.writeFileSync(tmp, s);
const NIGHTS = `(()=>{const G=NoirWorld.game,R={},dt=1/60,tick=n=>{for(let i=0;i<n;i++)G.tick(dt)},T=window.__TXL||null,CF=window.__CFg;
const tr=(k,f)=>{try{R[k]=!!f()}catch(e){R[k]=false}};tick(30);NoirWorld.render();
tr('ночи: прогресс сохраняется',()=>{G.save();return localStorage.getItem('winter_noir_giants')!==null});
tr('ночи: экран ночи открывается и закрывается',()=>{G.openNight();const a=G.NX.open===1;G.NX.ready=1;G.closeNight();tick(5);return a&&G.NX.open===0});
tr('ночи: усиление меча покупается за угли',()=>{G.PR.em=999;const u=G.PR.up[0];G.buy(0);return G.PR.up[0]===u+1&&G.PR.em<999});
tr('ночи: усиление здоровья и листьев',()=>{G.buy(1);G.buy(2);return G.PR.up[1]>0&&G.PR.up[2]>0});
tr('ночи: поражение — шаг назад',()=>{const d=G.PR.deaths;G.openDead();const a=G.NX.dead===1;G.closeDead(false);tick(5);return a&&G.PR.deaths===d+1&&G.NX.dead===0});
tr('ночи: гиганты растут с каждой ночью',()=>CF.giantSize(1)<CF.giantSize(8)&&CF.giantSize(8)<CF.giantSize(30));
tr('ночи: пропасти шире с каждой ночью',()=>CF.chasmWidth(1)<CF.chasmWidth(10));
tr('ночи: монстры крепче и быстрее',()=>CF.toughness(10)>CF.toughness(1)&&CF.quickness(10)>CF.quickness(1));
tr('ночи: земля новой ночи сложнее',()=>CF.nightGround(1,Math.random).chasms.length<CF.nightGround(9,Math.random).chasms.length);
const pos=()=>JSON.stringify(T?Object.keys(T.DBG).filter(k=>Array.isArray(T.DBG[k])).map(k=>T.DBG[k].slice(0,3)):0);
if(T)tr('текстуры: предметы ночи построены',()=>T.DBG.tris>0);
const p0=pos(),s0=String(G.GND.o.seed);
tr('новая ночь: новый мир',()=>{G.PR.n++;G.regrow();tick(5);NoirWorld.render();return String(G.GND.o.seed)!==s0});
if(T)tr('новая ночь: другие предметы',()=>pos()!==p0&&T.DBG.tris>0);
if(typeof T==='object'&&T&&T.DBG.snag!==undefined){tr('формы: сухие деревья за полем',()=>(T.DBG.snag||[]).length>0);
 tr('формы: столбы разных видов',()=>{const s=new Set;for(let i=0;i<6;i++){G.regrow();NoirWorld.render();for(const p of T.DBG.pole||[])s.add(p[2])}return s.size>=4})}
tr('после новых ночей ошибок рисования нет',()=>NoirWorld.webglError()===0);return R})()`;
const b = await puppeteer.launch({ executablePath: exe, protocolTimeout: 1200000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const er = [], bad = []; let n = 0;
const run = async (q, code, vp) => { const g = await b.newPage(); await g.setViewport(vp); g.on('pageerror', e => er.push(String(e).slice(0, 200))); g.on('console', m => { if (m.type() === 'error') er.push(m.text().slice(0, 200)) });
  await g.evaluateOnNewDocument('window.requestAnimationFrame=()=>1'); await g.goto('file://' + tmp + q); await g.waitForFunction('document.body.dataset.ready', { timeout: 300000, polling: 200 });
  const r = await g.evaluate(code); await g.close(); for (const [k, v] of Object.entries(r)) { n++; console.log(v ? '  да ' : '  НЕТ', k); if (!v) bad.push(k) } };
await run('?seed=84', '(' + SK + ')().then(r=>r.R)', { width: 844, height: 390 });
await run('?new', NIGHTS, { width: 390, height: 844, isMobile: true, hasTouch: true });
await b.close(); fs.unlinkSync(tmp);
console.log('умений', n, 'не работает', bad.length, 'ошибок в консоли', er.length, er.slice(0, 5));
console.log('ИТОГ:', bad.length || er.length ? 'FAIL' : 'PASS'); process.exit(bad.length || er.length ? 1 : 0);
