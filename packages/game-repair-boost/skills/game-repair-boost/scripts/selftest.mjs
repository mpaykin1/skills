#!/usr/bin/env node
// Ловушки для самого доктора: здоровая игра обязана пройти, больная — упасть по каждой болезни, замёрзшая — не подвесить бота.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'doctor-')); let bad = 0;
const run = (n, ...a) => { const out = path.join(tmp, n); const r = spawnSync('node', [path.join(here, 'doctor.mjs'), path.join(here, 'traps', n + '.html'), '--out', out, '--no-webkit', ...a], { encoding: 'utf8', timeout: 400000 }); let j = null; try { j = JSON.parse(fs.readFileSync(path.join(out, 'report.json'))); } catch {} return { code: r.status, j, log: r.stdout + r.stderr }; };
const check = (ok, t) => { console.log((ok ? 'OK   ' : 'ЛОВУШКА ') + t); if (!ok) bad++; };
const only = process.argv[2];
if (!only || only === 'portal') { // площадка и память о поломках: здоровая проходит, больная падает по каждому пункту, починенная подтверждается, повторная поломка замечена
  const src = fs.readFileSync(path.join(here, 'traps', 'portal.html'), 'utf8'), cs = path.join(tmp, 'игра.cases.mjs'), f = path.join(tmp, 'portal.html'); fs.copyFileSync(path.join(here, '../assets/cases.sample.mjs'), cs);
  const go = (n, ...a) => spawnSync('node', [path.join(here, n), f, ...a], { encoding: 'utf8', timeout: 400000 }), put = ill => fs.writeFileSync(f, ill ? src.replace('/*ILL*/false', 'true') : src);
  put(true); const a = go('portal.mjs', '--basic', '--out', path.join(tmp, 'p1')), ill = ['english', 'text-size', 'dialogs', 'gameplay-start', 'no-ads', 'mute'].filter(i => !a.stdout.includes('portals.md#' + i)); check(a.status === 1 && !ill.length, 'площадка нашла все болезни' + (ill.length ? ', пропустила: ' + ill : '')); if (ill.length) console.log(a.stdout + a.stderr);
  const k = (...x) => go('cases.mjs', '--cases', cs, '--out', path.join(tmp, 'c'), ...x), n = (r, w) => (r.stdout.match(new RegExp('^' + w, 'gm')) || []).length; const c1 = k(); check(c1.status === 1 && n(c1, 'FAIL ') === 2, 'случаи повторили обе поломки'); if (n(c1, 'FAIL ') !== 2) console.log(c1.stdout + c1.stderr);
  { // неверный вызов видеокарты и безымянная кнопка; без инструментов — SKIP, а не «прошло»
    const g = path.join(tmp, 'gl.html'), page = bad => `<!doctype html><html lang="en"><title>t</title><style>body{margin:0;user-select:none}</style><canvas></canvas><button ${bad ? '' : 'aria-label="Play"'} style="position:fixed;top:300px;left:100px;width:90px;height:60px"></button><script>const gl=document.querySelector('canvas').getContext('webgl2');gl.clear(gl.COLOR_BUFFER_BIT);${bad ? 'gl.enable(-999)' : ''}</script></html>`;
    for (const ill of [true, false]) { fs.writeFileSync(g, page(ill)); const o = spawnSync('node', [path.join(here, 'portal.mjs'), g, '--lint', '--out', path.join(tmp, 'gl')], { encoding: 'utf8', timeout: 400000 }).stdout; if (/не установлен/.test(o)) { console.log('SKIP  webgl-lint / axe-core не установлены'); break; } const hit = /WARN Нет неверных/.test(o) && /WARN Кнопки и надписи/.test(o), ok = ill ? hit : /OK   Нет неверных/.test(o) && /OK   Кнопки и надписи/.test(o); check(ok, ill ? 'найдены неверный вызов видеокарты и безымянная кнопка' : 'исправные вызовы и кнопка не ругаются'); if (!ok) console.log(o); }
  }
  put(false); const b = go('portal.mjs', '--basic', '--out', path.join(tmp, 'p2')); check(b.status === 0, 'площадка не ругает здоровую игру'); if (b.status) console.log(b.stdout + b.stderr);
  const c2 = k('--fixed', 'controls-before-need,respawn-safe'); check(c2.status === 0 && /\[verified\]/.test(c2.stdout), 'починка подтверждена двумя прогонами'); if (c2.status) console.log(c2.stdout + c2.stderr);
  put(true); const c3 = k(); check(/возвращалась 1/.test(c3.stdout), 'вернувшаяся поломка замечена');
  fs.writeFileSync(f, '<!doctype html><p>пусто'); const c4 = k(); check(c4.status === 1 && n(c4, 'BLOCKED') === 2, 'не дошли до места — BLOCKED, а не «прошло»');
}
if (only === 'portal') { console.log(bad ? `ИТОГ: пропущено ${bad}` : 'ИТОГ: площадка и случаи исправны'); process.exit(bad ? 1 : 0); }
{ // эталон: полный отчёт проходит, испорченный — падает по каждой причине
  const et = path.join(here, 'etalon.mjs'), E = JSON.parse(fs.readFileSync(path.join(here, '../assets/etalon-zhivoy-gruz.json'))), f = path.join(tmp, 'etalon.json'), go = (...a) => spawnSync('node', [et, ...a], { encoding: 'utf8' });
  check(go('--blank', f).status === 0 && go(f).status === 1, 'пустой отчёт не проходит');
  const R = JSON.parse(fs.readFileSync(f)); let k = 0; for (const p of E.пункты) { const r = R.пункты[p.id]; r.КБ = 1; for (const [n, [, v]] of Object.entries(p.цифры)) r.цифры[n] = v; for (let i = 0; i < p.снимков; i++) { const b = Buffer.alloc(5000, ++k & 255); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(k, 8); fs.writeFileSync(path.join(tmp, `s${k}.png`), b); r.снимки.push(`s${k}.png`); } }
  const save = x => fs.writeFileSync(f, JSON.stringify(x)); save(R); check(go(f).status === 0, 'полный отчёт проходит'); go('--blank', f); check(go(f).status === 0, 'повторный запуск не затирает отчёт');
  for (const [t, re, ill] of [['нет цифры', /нет цифры/, r => { r['1'].цифры[Object.keys(r['1'].цифры)[0]] = null; }], ['цифра хуже нормы', /нужно = 100/, r => { r['1'].цифры[Object.keys(r['1'].цифры)[0]] = 70; }], ['пункт без снимка', /снимков 0/, r => { r['16.1'].снимки = []; }], ['чужой снимок', /уже использован/, r => { r['16.1'].снимки = [r['1'].снимки[0]]; }], ['файла снимка нет', /снимка нет/, r => { r['16.1'].снимки = ['нет.png']; }]]) { const X = structuredClone(R); ill(X.пункты); save(X); const o = go(f); check(o.status === 1 && re.test(o.stdout), 'эталон нашёл: ' + t); }
  const txt = fs.readFileSync(path.join(here, '../assets', E.текст), 'utf8'); check(E.пункты.every(p => new RegExp('^' + p.id.replace('.', '\\.') + '\\. ', 'm').test(txt)), 'каждый пункт норм есть в тексте промпта');
}
{ // смотритель: 200 мест без похожих соседей, все причины, подложенные копии пойманы
  const V = await import('../assets/variety-guard.mjs'); let sd = 7; const rnd = () => { sd = (sd + 0x6D2B79F5) >>> 0; let t = sd; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const n = (w, c) => Array.from({ length: c }, (_, i) => w + i), pools = { вид: n('вид', 8), дорога: n('дорога', 5), дома: n('дома', 4), предмет: n('предмет', 14), где: n('где', 4), свет: n('свет', 5), воздух: n('воздух', 5), история: n('история', 8) };
  let bad1 = 0, caught = 0, ms = 0; const causes = new Set(), force = new Set(), P = []; let g = V.newGuard();
  for (let i = 0; i < 200; i++) { const before = g.last.slice(), t0 = performance.now(), p = V.nextPlace(g, pools, rnd); ms = Math.max(ms, i > 20 ? performance.now() - t0 : 0); if (V.why(before, p).length) bad1++; causes.add(p.причина); force.add(p.сила); P.push(p); g = JSON.parse(JSON.stringify(g)); if (i % 20 === 19 && V.why(g.last, { ...p }).length) caught++; }
  check(!bad1 && P.every((p, i) => !i || V.diff(p, P[i - 1]) >= 5), `смотритель: 200 мест без похожих соседей (плохих ${bad1})`); check(causes.size === 10 && force.size === 5 && !V.missing(g, pools).length, 'смотритель: все причины, силы и варианты встретились'); check(caught === 10, 'смотритель: подложенные копии пойманы');
  const z = V.newGuard(), Z = Array.from({ length: 100 }, () => V.nextPlace(z, pools, rnd, { main: ['огонь', 'время'], ban: 'вода' })); check(!Z.some(p => p.причина === 'вода') && z.log.every(l => l.ok), 'смотритель: запретная причина района не появилась'); console.log('     самое долгое место, мс: ' + ms.toFixed(2));
}
if (only === 'etalon') { console.log(bad ? `ИТОГ: пропущено ${bad}` : 'ИТОГ: эталон и смотритель исправны'); process.exit(bad ? 1 : 0); }
if (only !== 'frozen') {
const h = run('healthy', '--seconds', '6'); check(h.code === 0 && !h.j?.findings.some(f => f.level === 'WARN'), 'здоровая игра проходит без замечаний'); if (h.code) console.log(h.log);
const s = run('sick', '--seconds', '8', '--soak', '60'), ids = (s.j?.findings || []).filter(f => f.level !== 'HINT').map(f => f.id + '|' + f.text); check(s.code === 1, 'больная игра не проходит');
for (const [re, t] of [[/^cpuPixelOps/, 'пиксели процессором'], [/^external/, 'файлы из интернета'], [/^screen-moves/, 'экран едет от джойстика'], [/^error\|Телефон: .*undefinedShot/, 'ошибка при выстреле'], [/^error\|Второй заход: .*null/, 'ошибка у вернувшегося игрока'], [/^error\|Компьютер.*already been declared/, 'занятые имена t, P'], [/^hidden-sound/, 'звук в свёрнутой вкладке'], [/^leak-voices/, 'утечка звука'], [/^ui-covered/, 'накрытая кнопка']]) check(ids.some(i => re.test(i)), 'найдено: ' + t);
// Лечащий слой обязан вылечить больную игру и не испортить здоровую.
const layer = fs.readFileSync(path.join(here, '../assets/boost-layer.js'), 'utf8');
for (const n of ['healthy', 'sick']) {
  const f = path.join(tmp, n + '-cured.html'); fs.writeFileSync(f, fs.readFileSync(path.join(here, 'traps', n + '.html'), 'utf8').replace('<meta charset="utf-8">', m => m + '<script>' + layer + '</script>'));
  const out = path.join(tmp, n + '-cured'), r = spawnSync('node', [path.join(here, 'doctor.mjs'), f, '--out', out, '--seconds', '6', '--no-webkit'], { encoding: 'utf8', timeout: 400000 }), F = JSON.parse(fs.readFileSync(path.join(out, 'report.json'))).findings.map(x => x.id);
  if (n === 'healthy') check(r.status === 0, 'слой не портит здоровую игру'); else check(!F.includes('screen-moves') && !F.includes('hidden-sound') && F.includes('error'), 'слой закрепил экран и остановил звук, а ошибку игры не спрятал');
}
if (bad) console.log(s.log.slice(-3500));
}
{ // видеокарту отобрали: без лечения доктор обязан упасть, с gl-recover.js — пройти
  const src = fs.readFileSync(path.join(here, 'traps', 'lost.html'), 'utf8'), help = fs.readFileSync(path.join(here, '../assets/gl-recover.js'), 'utf8');
  for (const cured of [false, true]) { const f = path.join(tmp, `lost-${cured}.html`), out = path.join(tmp, `lost-${cured}`); fs.writeFileSync(f, cured ? src.replace('/*HELPER*/', () => help) : src); const r = spawnSync('node', [path.join(here, 'doctor.mjs'), f, '--out', out, '--seconds', '4', '--quick'], { encoding: 'utf8', timeout: 400000 }), j = JSON.parse(fs.readFileSync(path.join(out, 'report.json'))); check(cured ? j.metrics.blackout === 'ok' && r.status === 0 : j.findings.some(x => x.id === 'blackout' && x.level === 'FAIL'), cured ? 'gl-recover.js вернул картинку' : 'чёрный экран после потери видеокарты найден'); if (bad) console.log(r.stdout.slice(-900)); }
}
{ // бот-прохожий: хорошая игра проходит, больная падает по каждому пункту
  const f = path.join(tmp, 'walk.html'); fs.writeFileSync(f, '<!doctype html><meta charset="utf-8"><body><canvas></canvas>');
  for (const ill of [0, 1]) { const r = spawnSync('node', [path.join(here, 'proof.mjs'), f, '--adapter', path.join(here, 'traps', ill ? 'walk-sick.mjs' : 'walk-healthy.mjs')], { encoding: 'utf8', timeout: 200000 }); const n = (r.stdout.match(/^FAIL/gm) || []).length; check(ill ? n === 10 : r.status === 0, ill ? `прохожий нашёл все болезни мира (${n} из 10)` : 'прохожий пропускает здоровый мир'); if (ill ? n !== 10 : r.status) console.log(r.stdout, r.stderr.slice(-600)); }
}
const z = run('frozen', '--seconds', '10', '--quick'); check(z.code === 1 && z.j?.findings.some(f => f.id === 'freeze' && /frozen\.html:2/.test(f.text)), 'зависание найдено вместе со строкой, бот не завис');
if (bad) console.log(z.log.slice(-1200)); console.log(bad ? `ИТОГ: доктор пропустил ${bad}` : 'ИТОГ: доктор исправен'); process.exit(bad ? 1 : 0);
