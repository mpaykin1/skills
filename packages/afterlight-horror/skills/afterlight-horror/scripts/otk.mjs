#!/usr/bin/env node
// ОТК — контролёр качества скилла «Афтерлайт хоррор».
// Сам открывает готовую страницу, сам поворачивает камеру, меряет форму отдельно от краски и сравнивает с четырьмя эталонами.
// Слова исполнителя («сделано красиво», «эталон достигнут») сюда не передаются: на вход идёт только файл.
//
//   node otk.mjs игра.html                  проверить: 0 — принято, 1 — брак, 2 — проверить не удалось (тоже не принято)
//   node otk.mjs игра.html --stamp          при «принято» вложить паспорт в страницу; при браке старый паспорт вынуть
//   node otk.mjs --verify игра.html         быстро: паспорт есть, настоящий и относится именно к этому файлу
//   node otk.mjs --ratchet старый.json новый.json   планка не стала ниже
//   ключи: --out папка | --ready "выражение JS" | --tap "css кнопки старта" | --wait секунд | --desktop (игра для компьютера: без телефонного бюджета)
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import crypto from 'node:crypto';
import { createRequire } from 'node:module'; import { execFileSync, execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { vse, svet, dec, blizhe, kartina } from './merka.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), W = 960, H = 540, D = Math.PI / 180;
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
export const PLANKA = JSON.parse(fs.readFileSync(path.join(HERE, 'etalon.json'), 'utf8'));
export const OTK_SHA = sha(['otk.mjs', 'merka.mjs', 'perehvat.js', 'etalon.json'].map(f => sha(fs.readFileSync(path.join(HERE, f)))).join());
const PASS_RE = /<script type="application\/json" id="otk-passport">[\s\S]*?<\/script>/g;
const bare = html => html.replace(PASS_RE, '');

// ───────────── браузер и библиотеки ─────────────
function need(name) { const roots = [process.cwd() + '/', import.meta.url, '/opt/npm-tools/']; try { roots.push(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() + '/x.js'); } catch {} if (process.env.OTK_PLAYWRIGHT) roots.unshift(process.env.OTK_PLAYWRIGHT + '/'); for (const r of roots) { try { return createRequire(r)(name); } catch {} } return null; }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.css': 'text/css', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
function serve(file) {
  const root = path.dirname(file), used = new Set(); const srv = http.createServer((q, s) => { let p; try { p = path.join(root, decodeURIComponent(q.url.split('?')[0])); } catch { s.writeHead(400); return s.end(); } if (!(p + path.sep).startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } used.add(path.relative(root, p)); s.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ url: `http://127.0.0.1:${srv.address().port}/${encodeURIComponent(path.basename(file))}`, used, close() { srv.closeAllConnections?.(); srv.close(); } })));
}
// Библиотека с CDN: если сети к CDN нет, берём тот же пакет той же версии из npm
export function cdn(url) {
  let m = url.match(/^https:\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com)\/((?:@[\w.-]+\/)?[\w.-]+)@([\w.-]+)\/([\w./@-]+)/); if (!m) { const c = url.match(/^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/(?:r|0\.)(\d+)(?:\.\d+)?\/([\w.-]+)/); if (c) m = [0, 'three', `0.${c[1]}.0`, 'build/' + c[2]]; } if (!m || m[3].includes('..')) return null;
  const dir = path.join(os.tmpdir(), 'otk-cdn', m[1].replace('/', '+') + '@' + m[2]), f = path.join(dir, 'package', m[3]);
  if (!fs.existsSync(path.join(dir, 'package'))) { fs.mkdirSync(dir, { recursive: true }); try { const t = execFileSync('npm', ['pack', `${m[1]}@${m[2]}`, '--silent', '--pack-destination', dir], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split('\n').pop(); execFileSync('tar', ['xzf', path.join(dir, t), '-C', dir]); } catch { return null; } }
  return fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'text/javascript' } : null;
}

// ───────────── съёмка ─────────────
export async function snyat(file, { ready = '', tap = '', wait = 300, desktop = false, log = () => {} } = {}) {
  const pw = need('playwright') || need('playwright-core'); if (!pw) throw Error('Нет Playwright. Поставить: npm i -g playwright && npx playwright install chromium');
  file = path.resolve(file); if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); const html = fs.readFileSync(file, 'utf8'), id = sha(bare(html)), S = await serve(file), out = { file, id, views: [], errors: [] };
  // Страница не должна знать о проверке: иначе она может показать контролёру одно, а игроку другое
  const spy = html.match(/__OTK|otkMode|otk_main|navigator\s*\.\s*webdriver|HeadlessChrome/); if (spy) { S.close(); out.spy = spy[0]; return out; }
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  try {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: !desktop, hasTouch: !desktop }), p = await ctx.newPage(); // телефонная игра проверяется как на телефоне
     p.setDefaultTimeout(900000); p.on('pageerror', e => out.errors.push(String(e).slice(0, 240)));
    await p.route(u => u.protocol === 'https:', async r => { const c = cdn(r.request().url()); if (c) return r.fulfill(c); return r.continue().catch(() => {}); });
    await p.addInitScript(fs.readFileSync(path.join(HERE, 'perehvat.js'), 'utf8')); const t0 = Date.now(), sec = () => (Date.now() - t0) / 1000; await p.goto(S.url, { waitUntil: 'commit' });
    let was = '', calm = 0, st = null, tapped = !tap; while (sec() < wait) { // ждём, пока сцена достроится: числа перестали расти, заставка ушла
      await p.waitForTimeout(1500); st = await p.evaluate(() => window.__OTK?.state?.() ?? null).catch(() => null);
      if (!tapped && await p.locator(tap).first().isVisible().catch(() => false)) { await p.locator(tap).first().click({ force: true }).catch(() => {}); tapped = true; calm = 0; continue; }
      if (ready) { if (st && st.frames > 6 && await p.evaluate(h => { try { return !!(0, eval)(h); } catch { return false; } }, ready)) break; continue; }
      const now = st ? [st.tri, st.geo, st.tex, st.prog, sec() < 90 ? st.up : 0, st.cover].join() : ''; calm = st && now === was && !st.cover && st.frames > 6 ? calm + 1 : 0; was = now; if (calm >= 5) break; }
    out.wait = Math.round(sec()); if (!st || !st.tri) { out.none = true; return out; }
    log(`сцена готова за ${out.wait} с`);
    // Пять взглядов. Пятый зависит от содержимого файла: любая правка его меняет, подогнать картинку под него нельзя.
    const h = parseInt(id.slice(0, 8), 16), dice = ((h & 1) ? 1 : -1) * (12 + (h >>> 1) % 400 / 10), views = [['прямо', {}], ['влево 40°', { yaw: 40 * D }], ['вправо 40°', { yaw: -40 * D }], ['шаг вперёд', { fwd: 2.2 }], [`наугад ${dice > 0 ? 'влево' : 'вправо'} ${Math.abs(dice).toFixed(0)}°`, { yaw: dice * D, pitch: ((h >>> 12) % 160 / 10 - 8) * D }]];
    for (const [name, v] of views) { const s = await p.evaluate(([W, H, v]) => window.__OTK.snap(W, H, v), [W, H, v]); if (!s) continue; await p.waitForTimeout(2200); const s2 = await p.evaluate(([W, H, v]) => window.__OTK.snap(W, H, v), [W, H, { pose: s.pose, clay: false }]); s.color2 = s2.color; s.name = name; out.views.push(s); log('  снято: ' + name); }
    const per = await p.evaluate(() => window.__OTK.per.slice(-30)), mid = i => per.map(x => x[i]).sort((a, b) => a - b)[per.length >> 1] ?? 0; out.frame = { calls: mid(0), tri: mid(1) }; out.lamps = await p.evaluate(() => window.__OTK.lamps());
    // Готовый кадр: то, что видит игрок, со всей обработкой, но без кнопок
    await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas{visibility:visible!important}' }).catch(() => {}); await p.waitForTimeout(600); const png = (await p.screenshot({ timeout: 300000 })).toString('base64'); const q = await ctx.newPage(); await q.goto('about:blank');
    out.final = await q.evaluate(async ([u, W, H]) => { const i = new Image(); i.src = 'data:image/png;base64,' + u; await i.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(i, 0, 0, W, H); const a = new Uint8Array(g.getImageData(0, 0, W, H).data.buffer); let s = ''; for (let k = 0; k < a.length; k += 32768) s += String.fromCharCode.apply(null, a.subarray(k, k + 32768)); return btoa(s); }, [png, W, H]); out.png = png;
    out.scripts = await q.evaluate(h => [...new DOMParser().parseFromString(h, 'text/html').scripts].filter(s => !s.src && !/json/.test(s.type)).map(s => s.textContent), bare(html)).then(a => a.map(t => sha(t)));
    out.files = Object.fromEntries([...S.used].sort().filter(f => f !== path.basename(file)).map(f => [f, sha(fs.readFileSync(path.join(path.dirname(file), f)))]));
    return out;
  } finally { await b.close().catch(() => {}); S.close(); }
}

// ───────────── суд ─────────────
const PO = { steny: v => v.F.wall, pol: v => v.F.floor, voda: v => v.F.water, lom: v => v.F.crease, lysina: v => v.K.bald, melkaya: v => v.K.oct[0], srednyaya: v => v.K.oct[2], krupnaya: v => v.K.oct[4], ryab: v => v.K.oct[0] / Math.max(1e-6, v.K.oct[3]), dal: v => v.F.far + v.F.sky, bliz: v => v.F.near, zhizn: v => v.mv };
export function izmerit(sn) {
  const V = sn.views.map(s => ({ name: s.name, ...vse(s, { color: s.color2 }) })), X = {}; for (const k in PO) { const a = V.map(PO[k]); X[k] = { avg: a.reduce((p, q) => p + q, 0) / a.length, min: Math.min(...a), max: Math.max(...a) }; }
  const L = svet(dec(sn.final), W, H), one = v => ({ one: v }); Object.assign(X, { kontrast: one(L.p95 / Math.max(1, L.p50)), srednyaya_yarkost: one(L.p50), mrak: one(L.crush), peresvet: one(L.burn), teplo: one(L.warm), holod: one(L.cold), vyzovy: one(Math.max(sn.frame.calls, ...sn.views.map(v => v.calls))), treugolniki: one(Math.max(sn.frame.tri, ...sn.views.map(v => v.tri))), /* худший из взглядов, а не удачный миг */ lampy: one(sn.lamps.on), lampy_vykl: one(sn.lamps.off), oshibki: one(sn.errors.length) });
  // Вид сверху узнаём сами: камера смотрит вниз круче 20° и до середины кадра дальше 8 м. Исполнитель это не выбирает и не заявляет.
  const vz = V[0].vz, sverhu = vz.nak >= 20 && vz.dal >= 8; if (sverhu) {
    const a = V.map(v => blizhe(v.F, vz.dal * .62)); X.sv_bliz = { avg: a.reduce((p, q) => p + q, 0) / a.length, min: Math.min(...a), max: Math.max(...a) };
    const w = 2 * Math.round(H * PLANKA.sverhu.kartina.size[0] / PLANKA.sverhu.kartina.size[1] / 2), c = dec(sn.final), o = new Uint8Array(w * H * 4), x0 = (W - w) >> 1; for (let y = 0; y < H; y++) o.set(c.subarray((y * W + x0) * 4, (y * W + x0 + w) * 4), y * w * 4); // середина кадра — ровно то, что видно на телефоне в руке
    const k = kartina(o, w, H); Object.assign(X, { sv_melkaya: one(k.oct[0]), sv_srednyaya: one(k.oct[2]), sv_krupnaya: one(k.oct[4]), sv_kontrast: one(k.p95 / Math.max(1, k.p50)) }); }
  return { X, V, sverhu };
}
// Для вида сверху пять планок сняты с картинки владельца, остальные те же самые
export const planki = sverhu => PLANKA.bars.map(b => sverhu && PLANKA.sverhu.bars.find(q => q.id === b.id) || b);
export function sud(X, { desktop = false, sverhu = false } = {}) {
  const rows = planki(sverhu).filter(b => !(desktop && b.phone)).map(b => { const v = X[b.m]?.[b.agg]; const ok = v !== undefined && Number.isFinite(v) && (b.op === '>=' ? v >= b.lim : v <= b.lim); return { ...b, v, ok }; });
  const med = a => { a = a.slice().sort((x, y) => x - y); const n = a.length; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; }, rel = k => X[k].avg / med(PLANKA.works.map(w => w.x[k].avg)), g = a => Math.exp(a.reduce((s, v) => s + Math.log(Math.max(1e-3, v)), 0) / a.length);
  const kx = PLANKA.sverhu?.kartina.x, score = { форма: rel('lom'), фактура: sverhu ? g(['melkaya', 'srednyaya', 'krupnaya'].map(k => X['sv_' + k].one / kx['sv_' + k])) : g(['melkaya', 'srednyaya', 'krupnaya'].map(rel)), жизнь: rel('zhizn') }; const bad = rows.filter(r => !r.ok);
  return { ok: !bad.length, rows, bad, score, better: !bad.length && Object.values(score).every(v => v >= 1) };
}
const pc = (r, v = r.v) => v === undefined ? 'нет' : r.pct ? (100 * v).toFixed(1) + '%' : v >= 1000 ? Math.round(v).toLocaleString('ru-RU') : (+v.toFixed(2)).toString();

const skolko = r => r.m.startsWith('sv_') ? 'картинка ' + pc(r, r.etalon[0]) : `эталоны ${pc(r, r.etalon[0])}…${pc(r, r.etalon[1])}`;

// ───────────── отчёт-картинка: красным — где примитив ─────────────
async function otchet(sn, mr, R, out, title) {
  const pw = need('playwright') || need('playwright-core'), b = await pw.chromium.launch({ args: ['--no-sandbox'] }), p = await (await b.newContext({ viewport: { width: 1480, height: 900 } })).newPage(), b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
  const views = sn.views.map((s, i) => { const v = mr.V[i], m = new Uint8Array(W * H); for (let k = 0; k < m.length; k++) m[k] = v.F._flat[k] === 1 || v.F._flat[k] === 2 ? 1 : v.K._bald[k] ? 2 : 0; return { name: s.name, c: s.color, m: b64(m), t: `голые плоскости ${(100 * (v.F.wall + v.F.floor)).toFixed(0)}% · лом формы ${(100 * v.F.crease).toFixed(0)}% · лысо ${(100 * v.K.bald).toFixed(0)}%` }; });
  const et = path.join(HERE, '..', 'references', mr.sverhu ? 'etalon-sverhu.jpg' : 'etalon.jpg'), eti = fs.existsSync(et) ? 'data:image/jpeg;base64,' + fs.readFileSync(et).toString('base64') : '';
  await p.setContent(`<meta charset="utf-8"><style>body{margin:0;padding:26px;background:#0d1418;color:#dfe8ec;font:15px/1.4 "Noto Sans","DejaVu Sans",sans-serif;width:1428px}h1{margin:0 0 4px;font-size:30px;color:${R.ok ? '#7fe0a0' : '#ff8a70'}}p{margin:0 0 16px;color:#9fb3bb}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.g figure{margin:0;background:#142027;border-radius:8px;overflow:hidden}canvas,img{width:100%;display:block}figcaption{padding:7px 10px;font-size:13px;color:#b9c8ce}figcaption b{color:#fff}table{border-collapse:collapse;margin-top:18px;width:100%;font-size:14px}td{padding:5px 10px;border-bottom:1px solid #1e2c34}td:nth-child(n+3){text-align:right;font-variant-numeric:tabular-nums}.n{color:#ff8a70}.y{color:#7fe0a0}</style><h1>${R.ok ? 'ПРИНЯТО' : 'БРАК'}</h1><p>${title} · планок ${R.rows.length - R.bad.length} из ${R.rows.length} · красным залита голая плоскость, жёлтым — место без фактуры</p><div class="g">${views.map((v, i) => `<figure><canvas id="c${i}" width="${W}" height="${H}"></canvas><figcaption><b>${v.name}</b> · ${v.t}</figcaption></figure>`).join('')}<figure><img src="data:image/png;base64,${sn.png}"><figcaption><b>готовый кадр</b> · как видит игрок</figcaption></figure></div>${eti ? `<div style="margin-top:12px"><img src="${eti}" style="border-radius:8px"><div style="font-size:13px;color:#b9c8ce;padding:6px 2px">${mr.sverhu ? `картинка владельца: «${PLANKA.sverhu.kartina.name}»` : 'эталоны владельца: Башня 1, Башня 2, Башня 3, Затопленный город'}</div></div>` : ''}<table>${R.rows.map(r => `<tr><td class="${r.ok ? 'y' : 'n'}">${r.ok ? '✔' : '✘'}</td><td>${r.name}</td><td class="${r.ok ? '' : 'n'}">${pc(r)}</td><td>${r.op === '>=' ? 'не меньше' : 'не больше'} ${pc(r, r.lim)}</td><td>${r.etalon ? skolko(r) : ''}</td></tr>`).join('')}</table>`);
  await p.evaluate(([V, W, H]) => { const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); V.forEach((v, i) => { const g = document.getElementById('c' + i).getContext('2d'), I = g.createImageData(W, H), c = un(v.c), m = un(v.m); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x), k = (y * W + x) * 4, q = m[a]; let r = c[a * 4], e = c[a * 4 + 1], b = c[a * 4 + 2]; if (q === 1) { r = r * .45 + 140; e *= .45; b = b * .45 + 12; } else if (q === 2) { r = r * .6 + 90; e = e * .6 + 70; b *= .6; } I.data[k] = r; I.data[k + 1] = e; I.data[k + 2] = b; I.data[k + 3] = 255; } g.putImageData(I, 0, 0); }); }, [views, W, H]);
  await p.screenshot({ path: path.join(out, 'otchet.png'), fullPage: true }); await b.close();
}

// ───────────── паспорт ─────────────
export const pasport = (sn, mr, R, desktop) => ({ v: 1, verdict: R.ok ? 'ПРИНЯТО' : 'БРАК', level: R.better ? 'лучше эталона' : R.ok ? 'как эталон' : 'ниже эталона', page: sn.id, scripts: sn.scripts, files: sn.files, otk: OTK_SHA, planka: PLANKA.v, budget: desktop ? 'компьютер' : 'телефон', vid: mr.sverhu ? 'сверху' : 'из глаз', date: new Date().toISOString(), views: sn.views.map(v => v.name), numbers: Object.fromEntries(R.rows.map(r => [r.id, +(+r.v).toFixed(4)])), score: Object.fromEntries(Object.entries(R.score).map(([k, v]) => [k, +v.toFixed(2)])), bad: R.bad.map(r => r.id) });
export function verify(file) {
  const html = fs.readFileSync(file, 'utf8'), m = [...html.matchAll(/<script type="application\/json" id="otk-passport">([\s\S]*?)<\/script>/g)]; if (!m.length) return { ok: false, why: 'паспорта нет: страница не проходила ОТК' }; if (m.length > 1) return { ok: false, why: 'паспортов больше одного' };
  let p; try { p = JSON.parse(m[0][1]); } catch { return { ok: false, why: 'паспорт не читается' }; } if (p.verdict !== 'ПРИНЯТО') return { ok: false, why: 'в паспорте не «ПРИНЯТО»' };
  if (p.page !== sha(bare(html))) return { ok: false, why: 'страницу правили после проверки: отпечаток не совпал' }; if (p.otk !== OTK_SHA) return { ok: false, why: 'паспорт выдан другой версией ОТК или при другой планке' };
  for (const [f, h] of Object.entries(p.files || {})) { const q = path.join(path.dirname(path.resolve(file)), f); if (!fs.existsSync(q) || sha(fs.readFileSync(q)) !== h) return { ok: false, why: 'файл рядом изменился после проверки: ' + f }; }
  const R = planki(p.vid === 'сверху').filter(b => !(p.budget === 'компьютер' && b.phone)), low = R.filter(b => { const v = p.numbers?.[b.id]; return !(typeof v === 'number' && (b.op === '>=' ? v >= b.lim - 5e-5 : v <= b.lim + 5e-5)); }); if (low.length) return { ok: false, why: 'числа в паспорте не проходят планку: ' + low.map(b => b.name).join(', ') };
  return { ok: true, p };
}
export function ratchet(a, b) { const A = JSON.parse(fs.readFileSync(a, 'utf8')), B = JSON.parse(fs.readFileSync(b, 'utf8')), low = []; for (const [x, list] of [...A.bars.map(x => [x, B.bars]), ...(A.sverhu?.bars || []).map(x => [{ ...x, name: x.name + ' (вид сверху)' }, B.sverhu?.bars || []])]) { const y = list.find(q => q.id === x.id); if (!y) low.push('убрана планка: ' + x.name); else if (y.op !== x.op || y.m !== x.m || y.agg !== x.agg || (x.op === '>=' ? y.lim < x.lim - 1e-9 : y.lim > x.lim + 1e-9)) low.push(`ослаблена планка: ${x.name}`); } return low; }

// ───────────── командная строка ─────────────
export async function proverit(file, o = {}) {
  const say = o.quiet ? () => {} : console.log, sn = await snyat(file, { ...o, log: say }); if (sn.spy) return { ok: false, code: 1, sn, why: `страница знает о проверке («${sn.spy}») и может показать контролёру не то, что игроку` };
  if (sn.none || !sn.views.length) return { ok: false, code: 2, sn, why: 'не нашёл объёмной сцены Three.js. Не проверено — значит, не принято' + (sn.errors.length ? '. Ошибки страницы: ' + sn.errors.slice(0, 3).join(' | ') : '') };
  const mr = izmerit(sn), R = sud(mr.X, { ...o, sverhu: mr.sverhu }); return { ok: R.ok, code: R.ok ? 0 : 1, sn, mr, R };
}
async function main() {
  const A = process.argv.slice(2), flag = n => A.includes('--' + n), val = (n, d) => { const i = A.indexOf('--' + n); return i >= 0 ? A[i + 1] : d; }, KEYS = ['out', 'ready', 'tap', 'wait'], file = A.filter((a, i) => !a.startsWith('--') && !KEYS.includes((A[i - 1] || '').slice(2)))[0];
  if (flag('ratchet')) { const [a, b] = A.filter(x => !x.startsWith('--')), low = ratchet(a, b); low.forEach(l => console.log('✘ ' + l)); console.log(low.length ? 'Планку опускать нельзя.' : '✔ Планка не ниже прежней.'); process.exit(low.length ? 1 : 0); }
  if (!file) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split("\n").slice(1, 10).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(2); }
  if (flag('verify')) { const v = verify(file); console.log(v.ok ? `✔ Паспорт настоящий: ${v.p.level}, ${v.p.date.slice(0, 10)}` : '✘ ' + v.why); process.exit(v.ok ? 0 : 1); }
  const desktop = flag('desktop'), out = path.resolve(val('out', 'otk-report')); fs.mkdirSync(out, { recursive: true }); console.log('ОТК открывает страницу: ' + path.basename(file)); const r = await proverit(file, { ready: val('ready', ''), tap: val('tap', ''), wait: +val('wait', 300), desktop });
  if (!r.R) { console.log('\n✘ НЕ ПРИНЯТО: ' + r.why); fs.writeFileSync(path.join(out, 'otk.json'), JSON.stringify({ verdict: 'НЕ ПРИНЯТО', why: r.why }, null, 1)); if (flag('stamp')) snyatPasport(file); process.exit(r.code); }
  const { R, sn, mr } = r, P = pasport(sn, mr, R, desktop); fs.writeFileSync(path.join(out, 'otk.json'), JSON.stringify({ ...P, errors: sn.errors, all: mr.X }, null, 1)); await otchet(sn, mr, R, out, path.basename(file)); fs.writeFileSync(path.join(out, 'kadr.png'), Buffer.from(sn.png, 'base64'));
  if (mr.sverhu) console.log(`Вид сверху: камера наклонена на ${mr.V[0].vz.nak.toFixed(0)}°, до середины кадра ${mr.V[0].vz.dal.toFixed(1)} м. Ближний план, фактура и контраст — по картинке владельца «${PLANKA.sverhu.kartina.name}».`);
  console.log(''); for (const x of R.rows) console.log(`${x.ok ? '✔' : '✘'} ${x.name.padEnd(46)} ${pc(x).padStart(9)}   ${x.op === '>=' ? '≥' : '≤'} ${pc(x, x.lim)}${x.etalon ? `   (${skolko(x)})` : ''}`);
  if (sn.errors.length) console.log('\nОшибки страницы:\n  ' + sn.errors.slice(0, 5).join('\n  ')); console.log('\nОтносительно среднего эталона: ' + Object.entries(R.score).map(([k, v]) => `${k} ×${v.toFixed(2)}`).join(', '));
  if (R.ok) console.log(`\n✔ ПРИНЯТО — ${P.level}`); else { console.log(`\n✘ БРАК: не взято планок — ${R.bad.length}. Что сделать:`); for (const h of new Set(R.bad.map(x => x.fix))) console.log('  → ' + h); }
  if (flag('stamp')) { snyatPasport(file); if (R.ok) { vlozhit(file, P); const v = verify(file); console.log(v.ok ? 'Паспорт вложен в страницу.' : 'Паспорт не прижился: ' + v.why); if (!v.ok) process.exit(1); } else console.log('Паспорт не выдан: лента «ЧЕРНОВИК» останется.'); }
  console.log('Картинка: ' + path.join(out, 'otchet.png')); process.exit(r.code);
}
export function vlozhit(file, P) { const h = bare(fs.readFileSync(file, 'utf8')), tag = `<script type="application/json" id="otk-passport">${JSON.stringify(P)}</script>`, i = h.lastIndexOf('</body>'); fs.writeFileSync(file, i >= 0 ? h.slice(0, i) + tag + h.slice(i) : h + tag); }
function snyatPasport(file) { const h = fs.readFileSync(file, 'utf8'), c = bare(h); if (c !== h) fs.writeFileSync(file, c); }
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main().catch(e => { console.error('✘ НЕ ПРИНЯТО: проверка не состоялась — ' + (e.stack || e)); process.exit(2); });
