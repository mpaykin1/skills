#!/usr/bin/env node
// Ловушки для самого доктора: здоровая игра обязана пройти, больная — упасть по каждой болезни, замёрзшая — не подвесить бота.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'doctor-')); let bad = 0;
const run = (n, ...a) => { const out = path.join(tmp, n); const r = spawnSync('node', [path.join(here, 'doctor.mjs'), path.join(here, 'traps', n + '.html'), '--out', out, '--no-webkit', ...a], { encoding: 'utf8', timeout: 400000 }); let j = null; try { j = JSON.parse(fs.readFileSync(path.join(out, 'report.json'))); } catch {} return { code: r.status, j, log: r.stdout + r.stderr }; };
const check = (ok, t) => { console.log((ok ? 'OK   ' : 'ЛОВУШКА ') + t); if (!ok) bad++; };
const only = process.argv[2];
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
{ // целостность моделей и проваливание: замкнутый куб и стоящий ящик проходят, куб без грани и ящик под полом — нет
  for (const ill of [0, 1]) { const out = path.join(tmp, 'models-' + ill), r = spawnSync('node', [path.join(here, 'models.mjs'), path.join(here, 'traps', ill ? 'models-sick.html' : 'models-healthy.html'), '--out', out, '--seconds', '5', '--adapter', path.join(here, 'traps', 'models.adapter.mjs')], { encoding: 'utf8', timeout: 200000 });
    let F = []; try { F = JSON.parse(fs.readFileSync(path.join(out, 'report.json'))).findings; } catch {} const lv = id => (F.find(f => f.id === id) || {}).level;
    check(ill ? lv('watertight') === 'FAIL' && lv('fall') === 'FAIL' : r.status === 0 && lv('watertight') === 'OK' && lv('fall') === 'OK', ill ? 'найдены дыра в модели и ящик под полом' : 'целые модели и стоящий ящик проходят'); if (bad) console.log(r.stdout.slice(-900), r.stderr.slice(-400)); }
}
const z = run('frozen', '--seconds', '10', '--quick'); check(z.code === 1 && z.j?.findings.some(f => f.id === 'freeze' && /frozen\.html:2/.test(f.text)), 'зависание найдено вместе со строкой, бот не завис');
if (bad) console.log(z.log.slice(-1200)); console.log(bad ? `ИТОГ: доктор пропустил ${bad}` : 'ИТОГ: доктор исправен'); process.exit(bad ? 1 : 0);
