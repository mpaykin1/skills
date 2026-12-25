#!/usr/bin/env node
// Бот-прохожий: крыши и ямы, станции и разговоры, стрелка, осмотр мышью, ползунки, мосты, одинаковые предметы.
//   node proof.mjs игра.html --adapter proof.adapter.mjs [--out отчёт] [--only roofs,stations]
// Адаптер объясняет боту эту игру. Образец и список функций: assets/proof.adapter.mjs. Чего в адаптере нет — SKIP.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
import { playwright, serve } from './lib.mjs';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; };
if (!A[0] || !opt('--adapter')) { console.error('node proof.mjs <игра.html> --adapter <файл.mjs> [--out папка] [--only имена]'); process.exit(2); }
const ad = (await import(pathToFileURL(path.resolve(opt('--adapter'))).href)).default, out = opt('--out'), only = opt('--only')?.split(',');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'proof-')), 'game.html');
fs.writeFileSync(tmp, ad.prepare ? await ad.prepare(fs.readFileSync(A[0], 'utf8')) : fs.readFileSync(A[0], 'utf8'));
const srv = await serve(tmp), br = await playwright().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const R = [], errs = []; const put = (level, id, text) => { R.push({ level, id, text }); console.log(level.padEnd(4), text); };
async function open(phone) {
  const c = await br.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 640, height: 400 } }), p = await c.newPage();
  p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300))); await p.goto(srv.url); await ad.start(p, phone); await p.evaluate(ad.api);
  p.has = await p.evaluate(() => Object.keys(window.PROOF)); return p;
}
const want = (p, id, ...f) => { if (only && !only.includes(id)) return false; const no = f.filter(x => !p.has.includes(x)); if (no.length) { put('SKIP', id, `${id}: в адаптере нет ${no.join(', ')}`); return false; } return true; };
const P = await open(false);

if (want(P, 'look', 'view', 'step')) {
  const v = () => P.evaluate(() => { for (let i = 0; i < 45; i++) window.PROOF.step(1 / 30); return window.PROOF.view(); }); const a = await v(); await P.mouse.move(250, 160); await P.mouse.down({ button: 'right' }); await P.mouse.move(420, 170, { steps: 8 }); const b = await v(); await P.mouse.up({ button: 'right' }); await P.evaluate(() => { for (let i = 0; i < 200; i++) { if (i % 20 === 0) window.PROOF.view(); window.PROOF.step(1 / 30); } }); const c = await v();
  const w = x => Math.abs(Math.atan2(Math.sin(x), Math.cos(x))); put(w(b.view - a.view) > .4 && w(b.hero - a.hero) < .2 && !b.fire && Math.min(w(c.view - c.hero), w(c.view - a.view)) < .5 ? 'OK' : 'FAIL', 'look', `Осмотр правой кнопкой: взгляд повернулся на ${w(b.view - a.view).toFixed(2)}, герой на ${w(b.hero - a.hero).toFixed(2)}`);
}
if (want(P, 'roofs', 'highPlaces', 'keys', 'step', 'state', 'reset')) { // заехал наверх — всегда есть выход
  const r = await P.evaluate(async () => { const G = window.PROOF, r = { n: 0, stay: 0, inside: 0, lost: 0, log: [] }, say = (n, t) => r.log.push(t + ' №' + n + (G.debug ? ' ' + G.debug() : ''));
    for (let n = 0; n < 40; n++) { const h = G.highPlaces(n); if (!h) continue; r.n++; G.reset(h, n * 1.7); let off = 0, bad = 0;
      for (let i = 0; i < 420; i++) { G.keys({ up: 1, left: n % 4 === 1 && i % 60 < 20, right: n % 4 === 2 && i % 50 < 20 }); G.step(1 / 30); const s = G.state(); if (s.inside) bad++; if (s.ground && s.y < h.top - 2.5) { off = 1; break; } }
      if (!off) { r.stay++; say(n, 'на крыше'); } else { const a = G.state(); let far = 0; for (let i = 0; i < 240; i++) { G.keys({ up: 1, left: i > 120 }); G.step(1 / 30); const s = G.state(); if (s.inside) bad++; far = Math.max(far, Math.hypot(s.x - a.x, s.z - a.z)); } if (far < 8) { r.lost++; say(n, 'не едет'); } }
      if (bad > 9) { r.inside++; say(n, 'в стене'); } if (n % 5 === 4) await new Promise(f => setTimeout(f)); } G.keys({}); return r; });
  put(r.n && !r.stay && !r.inside && !r.lost ? 'OK' : 'FAIL', 'roofs', `Крыши: ${r.n}, не смог съехать ${r.stay}, застрял в стене ${r.inside}, после спуска не едет ${r.lost}`); if (r.log.length) console.log('     ' + r.log.slice(0, 6).join('\n     '));
}
if (want(P, 'bridges', 'bridges')) {
  const b = await P.evaluate(() => window.PROOF.bridges()), hole = b.filter(x => x.solid < .97).length, near = b.filter((x, i) => b.some((y, j) => j !== i && y.look === x.look && Math.hypot(x.x - y.x, x.z - y.z) < 260)).length, same = b.length - new Set(b.map(x => x.look + '|' + x.size)).size;
  put(b.length && !hole && !near && !same ? 'OK' : 'FAIL', 'bridges', `Мосты: ${b.length}, с дырой в дороге ${hole}, одинаковых соседей ${near}, полных копий ${same}, ширина ${Math.min(...b.map(x => x.width)).toFixed(1)}–${Math.max(...b.map(x => x.width)).toFixed(1)} м`);
}
if (want(P, 'copies', 'copies')) {
  const c = await P.evaluate(() => window.PROOF.copies()), d = c.filter(x => x.total > x.unique);
  put(d.length ? 'FAIL' : 'OK', 'copies', d.length ? 'Одинаковые предметы: ' + d.map(x => `${x.type} ${x.total - x.unique} из ${x.total}`).join(', ') : `Одинаковых предметов нет, проверено видов: ${c.length}`);
}
if (want(P, 'reachable', 'nextStop')) {
  const r = await P.evaluate(() => { let bad = 0, n = 0; for (let i = 0; i < 40; i++) { const s = window.PROOF.nextStop(i); if (s == null) continue; n++; if (!s) bad++; } return { n, bad }; });
  put(r.n && !r.bad ? 'OK' : 'FAIL', 'reachable', `Станций поставлено ${r.n}, до которых не доехать ${r.bad}`);
}
if (want(P, 'stations', 'approach', 'drive', 'step', 'dialogue', 'hp', 'foesNear')) { // подъехал посреди боя — разговор начался, бой стих
  const r = await P.evaluate(async () => { const G = window.PROOF, r = { n: 0, no: 0, hurt: 0, foes: 0, silent: 0, log: [] }, say = (n, t) => r.log.push(t + ' №' + n + (G.debug ? ' ' + G.debug() : ''));
    for (let n = 0; n < 18; n++) { if (!G.approach(n)) continue; r.n++; let ok = 0, hurt = 0; for (let i = 0; i < 540; i++) { const h = G.hp(), d = G.drive(n); G.step(1 / 30); if (d < 9 && G.hp() < h - .01) hurt += h - G.hp(); if (i % 10 === 0) await new Promise(f => setTimeout(f, 60)); if (G.dialogue()) { ok = 1; break; } }
      if (ok) { for (let i = 0; i < 90; i++) { const h = G.hp(); G.step(1 / 30); if (G.hp() < h - .01) hurt += h - G.hp(); } r.foes += G.foesNear(); if (G.skip) { G.skip(); let back = 0; for (let i = 0; i < 40 && !back; i++) { await new Promise(f => setTimeout(f, 30)); G.skip(); G.leave && G.leave(); for (let k = 0; k < 15; k++) G.step(1 / 30); back = G.attacksOn(); } if (!back) { r.silent++; say(n, 'атаки не вернулись'); } } } else { r.no++; say(n, 'нет разговора'); } if (hurt > 1) { r.hurt++; say(n, 'урон ' + hurt.toFixed(1)); } } return r; });
  put(r.n && !r.no && !r.hurt && !r.silent && r.foes <= r.n * .7 ? 'OK' : 'FAIL', 'stations', `Станции: подъездов ${r.n}, разговор не начался ${r.no}, били во время разговора ${r.hurt}, враги не уехали ${r.foes}, после пропуска атаки не вернулись ${r.silent}`); if (r.log.length) console.log('     ' + r.log.slice(0, 8).join('\n     '));
}
if (want(P, 'settings', 'settings')) {
  const s = await P.evaluate(() => window.PROOF.settings()), bad = s.filter(x => !(x.low < x.mid && x.mid < x.high));
  put(s.length && !bad.length ? 'OK' : 'FAIL', 'settings', `Ползунки: ${s.map(x => `${x.name} ${x.low.toFixed(2)} / ${x.mid.toFixed(2)} / ${x.high.toFixed(2)}`).join('; ') || 'нет'}`);
}
const Q = !only || only.includes('dialogues') || only.includes('stops') ? await open(false) : { has: [] }; // своя страница: разговоры не должны мешать другим проверкам
if (want(Q, 'dialogues', 'talks', 'talkAt')) { // каждый разговор: на своём месте начинается всегда и виден на экране, в чужом месте молчит
  const bad = []; let n = 0; for (const name of await Q.evaluate(() => window.PROOF.talks())) { const r = { here: 0, hidden: 0, away: 0 }, N = 4;
    for (let k = 0; k < N; k++) for (const here of [true, false]) { const v = await Q.evaluate(([a, b, c]) => window.PROOF.talkAt(a, b, c), [name, here, k]); if (v == null) continue; n++; if (here) { if (!v) r.here++; else if (v === 'hidden') r.hidden++; } else if (v) r.away++; }
    if (r.here || r.hidden || r.away) bad.push(`${name}: не начался ${r.here}, не виден ${r.hidden}, начался не там ${r.away} (из ${N})`); }
  put(n && !bad.length ? 'OK' : 'FAIL', 'dialogues', `Разговоры на своих местах, проверок ${n}${bad.length ? ': ' + bad.join('; ') : ''}`);
}
if (want(Q, 'stops', 'parkAt', 'passAt')) { // нет «мёртвой зоны»: где стихли атаки, там и разговор; проскочить станцию нельзя
  const bad = []; for (const d of [5, 9, 13, 15, 17]) { let ok = 0; for (let k = 0; k < 4; k++) ok += await Q.evaluate(x => window.PROOF.parkAt(...x), [d, k]) ? 1 : 0; if (ok < 4) bad.push(`встал в ${d} м: ${ok} из 4`); }
  for (const v of [10, 20, 28]) for (const side of [0, 5]) { let ok = 0; for (let k = 0; k < 4; k++) ok += await Q.evaluate(x => window.PROOF.passAt(...x), [v, side, k]) ? 1 : 0; if (ok < 4) bad.push(`проезд ${v} м/с, сбоку ${side} м: ${ok} из 4`); }
  put(bad.length ? 'FAIL' : 'OK', 'stops', bad.length ? 'Станция молчит: ' + bad.join('; ') : 'Станция отвечает при любой остановке рядом и при проезде на скорости');
}
const H = await open(true);
if (want(H, 'arrow', 'arrow')) { // стрелка: видно цель — вдвое больше и над ней; смотришь верно — красная и ещё в полтора раза
  const g = []; for (const [d, a] of [[160, 1.4], [160, 0], [60, .27], [60, 0], [22, 0]]) g.push(await H.evaluate(x => window.PROOF.arrow(...x), [d, a]));
  if (process.env.PROOF_LOG) console.log(JSON.stringify(g)); const [far, farAim, near, nearAim, close] = g, k = far.size, top = x => Math.abs(x.x - x.tx) < 40; if (out) { fs.mkdirSync(out, { recursive: true }); await H.waitForTimeout(400); await H.screenshot({ path: path.join(out, 'arrow.png') }); }
  put(farAim.size > k * 1.4 && near.size > k * (near.aim ? 2.6 : 1.9) && nearAim.size > k * 2.6 && nearAim.aim && !far.aim && top(nearAim) && top(close) ? 'OK' : 'FAIL', 'arrow', `Стрелка: вдали ${k | 0}, вдали прямо ${farAim.size | 0}, цель видна ${near.size | 0}, видна и прямо ${nearAim.size | 0} точек; мимо места остановки на ${Math.abs(close.x - close.tx) | 0}`);
}
if (errs.length) put('FAIL', 'errors', 'Ошибки: ' + errs.slice(0, 3).join(' | '));
if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'proof.json'), JSON.stringify(R, null, 1)); }
const f = R.filter(x => x.level === 'FAIL').length; console.log(`ИТОГ: ${f ? `FAIL (${f})` : 'PASS'}`); await br.close(); srv.close?.(); process.exit(f ? 1 : 0);
