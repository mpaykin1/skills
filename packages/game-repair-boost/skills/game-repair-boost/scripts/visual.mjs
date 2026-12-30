#!/usr/bin/env node
// ВИЗУАЛЬНАЯ ПРОВЕРКА: мерцание и рябь, гличи и пустые кадры, дубли объектов, z-fighting, ошибки WebGL.
//   node visual.mjs <игра.html | папка | https://…>[#хэш] [--out папка] [--quick] [--engines chromium,webkit]
//        [--baseline старый.json] [--json файл] [--start "#кнопка"] [--no-lint]
// --quick — после каждой правки: только Chromium-телефон, без webgl-lint. Без --quick — полная: телефон Chromium + iPhone WebKit + webgl-lint.
// Код выхода: 0 PASS, 1 FAIL, 2 игра не запустилась. Опенсорсы (только в боте, в игру не попадают, 0 КБ):
//   playwright (Apache-2.0), pixelmatch (ISC), pngjs (MIT), ssim.js (MIT), webgl-lint (MIT):  npm i playwright pixelmatch@5.3.0 pngjs@7.0.0 ssim.js@3.5.0 webgl-lint@1.11.4
// Как устроено: время в игре идёт только по команде бота (виртуальные часы из lib.mjs), поэтому один и тот же момент можно нарисовать дважды,
// а соседние кадры — ровно через 1/60 секунды. Тормоза программной видеокарты на результат не влияют.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { need, playwright, serve, START, CLOCK, advance } from './lib.mjs';

// Лимиты. Менять только с решения владельца. Старая игра, уже хуже лимита: правка не должна делать хуже (+10%), см. --baseline.
export const LIMITS = {
  stillPct: 5,       // % экрана, который меняется, хотя время не шло (случайное мерцание, анимация «по кадрам»)
  shimmerPct: 0.3,   // % экрана, который мигает туда-обратно за ряд кадров (рябь, z-fighting, объект то есть, то нет)
  glitches: 0,       // одиночных битых или пустых кадров между нормальными
  dupes: 0,          // одинаковых объектов в одном месте (одна форма, один материал, одна матрица)
  zfight: 0,         // одна форма в одном месте, но разные непрозрачные материалы — будут драться за глубину
  copies: 0,         // новая копия появилась поверх старого объекта, а старый остался (сбитый столб стоит и лежит)
  glErrors: 0,       // ошибок WebGL (getError) за проверку
  shaderFails: 0,    // шейдеров, которые не собрались
  lint: 0,           // замечаний webgl-lint (неверные вызовы видеокарты)
};
const NAMES = { stillPct: 'Картинка меняется без хода времени, % экрана', shimmerPct: 'Мерцание и рябь при движении, % экрана', glitches: 'Битые или пустые кадры', dupes: 'Дубли объектов на одном месте', zfight: 'Z-fighting (одна форма, разные материалы)', copies: 'Копия поверх старого объекта', glErrors: 'Ошибки WebGL', shaderFails: 'Несобранные шейдеры', lint: 'Замечания webgl-lint' };
const RECIPE = { stillPct: 'still', shimmerPct: 'shimmer', glitches: 'glitch', dupes: 'dupes', zfight: 'zfight', copies: 'copies', glErrors: 'gl-errors', shaderFails: 'gl-errors', lint: 'gl-errors' };

const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; }, has = k => A.includes(k);
if (!A[0] || A[0].startsWith('--')) { console.error('node visual.mjs <игра.html|папка|url>[#хэш] [--out папка] [--quick] [--engines chromium,webkit] [--baseline старый.json]'); process.exit(2); }
const REV = +(process.env.VISUAL_REV || 5), quick = has('--quick'), out = opt('--out'), jsonOut = opt('--json'), FRAMES = quick ? 14 : 20;
const engines = (opt('--engines') || (quick ? 'chromium' : 'chromium,webkit')).split(',');
const PNG = need('pngjs')?.PNG, pixelmatch = need('pixelmatch'), ssimMod = need('ssim.js'), ssim = ssimMod && (ssimMod.ssim || ssimMod.default || ssimMod);
if (!PNG || !pixelmatch || !ssim) { console.error('Нужны pngjs, pixelmatch и ssim.js: npm i pixelmatch@5.3.0 pngjs@7.0.0 ssim.js@3.5.0'); process.exit(2); }
const lintFile = (() => { for (const r of [process.cwd() + '/', import.meta.url]) try { return createRequire(r).resolve('webgl-lint/webgl-lint.js'); } catch {} return null; })();
const base = opt('--baseline') && fs.existsSync(opt('--baseline')) ? JSON.parse(fs.readFileSync(opt('--baseline'), 'utf8')).metrics : null;
if (out) fs.mkdirSync(out, { recursive: true });

// Датчик внутри игры: ловит сцены three.js (через штатный крючок __THREE_DEVTOOLS__, работает и для кода в модулях), контексты WebGL, ошибки и шейдеры.
const VPROBE = () => {
  const V = window.__vis = { scenes: new Set(), renderers: new Set(), last: new Map(), ctx: [], glErr: {}, shaderFails: 0, lost: 0 };
  const dev = window.__THREE_DEVTOOLS__ || (window.__THREE_DEVTOOLS__ = new EventTarget());
  const hook = r => { if (V.renderers.has(r)) return; V.renderers.add(r); const o = r.render; r.render = function (s, c) { if (s && s.isScene && c) { V.scenes.add(s); V.last.set(s, c); } return o.call(this, s, c); }; };
  dev.addEventListener('observe', e => { const o = e.detail; if (!o) return; if (o.isScene) V.scenes.add(o); else if (o.render && o.domElement && o.info) hook(o); });
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = gc.call(this, k, ...a); if (g && /webgl/.test(k) && !V.ctx.includes(g)) V.ctx.push(g); if (g && k === '2d') V.c2 = (V.c2 || 0) + 1; return g; };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue; const lp = C.prototype.linkProgram;
    C.prototype.linkProgram = function (p) { const r = lp.call(this, p); try { if (!this.getProgramParameter(p, this.LINK_STATUS) && !this.isContextLost()) V.shaderFails++; } catch {} return r; };
  }
  document.addEventListener('webglcontextlost', () => V.lost++, true);
  V.errors = () => { for (const g of V.ctx) { for (let i = 0, e; i < 8 && (e = g.getError()); i++) if (e !== g.CONTEXT_LOST_WEBGL) V.glErr[e] = (V.glErr[e] || 0) + 1; } };
  // Обход сцены: что видно, где стоит, какой формы и из чего. Своих классов three.js не нужно — только поля объектов.
  V.scan = () => {
    const list = [], inst = []; const r6 = v => Math.round(v * 1000) / 1000;
    const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const mats = m => (Array.isArray(m) ? m : [m]).filter(Boolean);
    const box = (g, e) => { if (!g.boundingBox && g.computeBoundingBox) try { g.computeBoundingBox(); } catch {} const b = g.boundingBox; if (!b || !isFinite(b.min.x)) return null;
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < 8; i++) { const x = i & 1 ? b.max.x : b.min.x, y = i & 2 ? b.max.y : b.min.y, z = i & 4 ? b.max.z : b.min.z;
        const w = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], w[k]); hi[k] = Math.max(hi[k], w[k]); } } return [...lo, ...hi]; };
    const mul = (a, b) => { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = v; } return r; };
    let si = 0;
    for (const s of V.scenes) { s.updateMatrixWorld?.(); s.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.geometry || !shown(o)) return;
      const ms = mats(o.material); if (!ms.length || ms.every(m => m.visible === false || (m.transparent && m.opacity < 0.01))) return;
      const e = o.matrixWorld.elements, key = o.geometry.uuid + '|' + ms.map(m => m.uuid).join(','), mx = e.map(r6).join(',');
      // «Твёрдый» материал дерётся за глубину. Не дерутся: прозрачные, без записи глубины, со сдвигом polygonOffset и обводки «вывернутой оболочкой» (своя вершинная программа).
      const solid = ms.every(m => !m.transparent && m.depthTest !== false && m.depthWrite !== false && !m.polygonOffset && m.blending === 1 && !m.isShaderMaterial && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')), side = ms.map(m => m.side | 0).join(',');
      if (o.isInstancedMesh) { const a = o.instanceMatrix.array, n = Math.min(o.count, a.length / 16), seen = new Map();
        for (let i = 0; i < n; i++) { const m = a.subarray(i * 16, i * 16 + 16); if (Math.abs(m[0]) + Math.abs(m[5]) + Math.abs(m[10]) + Math.abs(m[1]) + Math.abs(m[4]) < 1e-6) continue; const k = Array.from(m, r6).join(','); seen.set(k, (seen.get(k) || 0) + 1); }
        for (const [k, c] of seen) if (c > 1) inst.push({ scene: si, name: o.name || o.geometry.type, count: c, box: box(o.geometry, mul(o.matrixWorld.elements, k.split(',').map(Number))) });
        return; }
      list.push({ scene: si, id: o.uuid, name: o.name || (o.parent && o.parent.name) || o.geometry.type, key, geo: o.geometry.uuid, mx, solid, side, box: box(o.geometry, e) });
    }); si++; }
    return { list, inst };
  };
  // Куда на экране падает рамка объекта: для снимка с обведёнными дублями.
  V.toScreen = (scene, b) => { const s = [...V.scenes][scene], c = s && V.last.get(s); if (!c || !b) return null; c.updateMatrixWorld?.();
    const P = c.projectionMatrix.elements, M = c.matrixWorldInverse.elements; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, front = 0;
    for (let i = 0; i < 8; i++) { const p = [i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]];
      const v = [0, 1, 2, 3].map(r => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
      const q = [0, 1, 2, 3].map(r => P[r] * v[0] + P[4 + r] * v[1] + P[8 + r] * v[2] + P[12 + r] * v[3]); if (q[3] <= 0) continue; front++;
      const sx = (q[0] / q[3] * 0.5 + 0.5) * innerWidth, sy = (0.5 - q[1] / q[3] * 0.5) * innerHeight; x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); }
    return front ? [x0, y0, x1, y1].map(Math.round) : null; };
};
// webgl-lint: без исключений (игра не ломается), без придирок к незаданным uniform — только настоящие ошибки вызовов.
const LINTCFG = () => { const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = gc.call(this, k, ...a);
  if (g && /webgl/.test(k)) try { const x = g.getExtension('GMAN_debug_helper'); if (x) { x.setConfiguration({ throwOnError: false, maxDrawCalls: 3000, failUnsetUniforms: false, failZeroMatrixUniforms: false, warnUndefinedUniforms: false, failUnrenderableTextures: true }); window.__lintOn = true; } } catch {} return g; }; };

// ---- картинки ----
const decode = b => PNG.sync.read(b);
const luma = (p, f = 2) => { const w = p.width / f | 0, h = p.height / f | 0, L = new Float32Array(w * h), C = [0, 1, 2].map(() => new Float32Array(w * h)), d = p.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = [0, 0, 0]; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { const k = ((y * f + j) * p.width + x * f + i) * 4; s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; }
    const q = y * w + x; for (let c = 0; c < 3; c++) C[c][q] = s[c] / (f * f); L[q] = 0.299 * C[0][q] + 0.587 * C[1][q] + 0.114 * C[2][q]; }
  return { w, h, L, C }; };
// Плотные пятна: точка считается, только если вокруг (5×5) таких же ≥ 60%, и пятно не меньше 30 точек. Дождь, зерно и тонкие края так отсеиваются.
function zones(mask, w, h) {
  const I = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += mask[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } }
  const dense = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!mask[y * w + x]) continue; const x0 = Math.max(0, x - 2), y0 = Math.max(0, y - 2), x1 = Math.min(w, x + 3), y1 = Math.min(h, y + 3);
    const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]; if (s >= (x1 - x0) * (y1 - y0) * 0.6) dense[y * w + x] = 1; }
  const seen = new Uint8Array(w * h), Z = []; let area = 0;
  for (let i = 0; i < w * h; i++) { if (!dense[i] || seen[i]) continue; const st = [i]; seen[i] = 1; let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; const pts = [];
    while (st.length) { const j = st.pop(), x = j % w, y = j / w | 0; n++; pts.push(j); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      for (const k of [j - 1, j + 1, j - w, j + w]) if (k >= 0 && k < w * h && dense[k] && !seen[k] && Math.abs((k % w) - x) <= 1) { seen[k] = 1; st.push(k); } }
    if (n >= 30) { area += n; Z.push({ n, box: [x0, y0, x1, y1], pts }); } }
  return { pct: +(area / (w * h) * 100).toFixed(3), zones: Z.sort((a, b) => b.n - a.n) };
}
// Структура кадра (часть SSIM без яркости): вспышка молнии её сохраняет, битый кадр — нет.
function structure(a, b) { let s = 0, n = 0; const B = 4;
  for (let y = 0; y + B <= a.h; y += B) for (let x = 0; x + B <= a.w; x += B) { let ma = 0, mb = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = (y + j) * a.w + x + i; ma += a.L[k]; mb += b.L[k]; } ma /= B * B; mb /= B * B;
    let va = 0, vb = 0, cv = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = (y + j) * a.w + x + i, da = a.L[k] - ma, db = b.L[k] - mb; va += da * da; vb += db * db; cv += da * db; }
    const sa = Math.sqrt(va / (B * B)), sb = Math.sqrt(vb / (B * B)); if (sa < 3 && sb < 3) continue; n++; if (sa >= 3 && sb >= 3) s += cv / Math.sqrt(va * vb); }
  return n ? s / n : 1; }
// Общая смена света (молния, вспышка, затемнение) — это не мерцание: такие пары кадров в подсчёт мигания не идут.
const gain = (a, b) => { const r = []; for (let i = 0; i < a.L.length; i += 7) if (b.L[i] > 20 && a.L[i] > 20) r.push(a.L[i] / b.L[i]); if (r.length < 50) return 1; r.sort((x, y) => x - y); const g = r[r.length >> 1]; return Math.abs(g - 1) > 0.08 ? Math.max(0.2, Math.min(5, g)) : 1; };
const spread = a => { let m = 0; for (const v of a.L) m += v; m /= a.L.length; let s = 0; for (const v of a.L) s += (v - m) ** 2; return { mean: m, std: Math.sqrt(s / a.L.length) }; };
// Уменьшенный кадр (среднее по квадрату 6×6): зерно, дождь и мелкая рябь усредняются, остаётся форма сцены.
const small = (p, f = 6) => { const w = p.width / f | 0, h = p.height / f | 0, o = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = [0, 0, 0]; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { const k = ((y * f + j) * p.width + x * f + i) * 4; s[0] += p.data[k]; s[1] += p.data[k + 1]; s[2] += p.data[k + 2]; }
    const k = (y * w + x) * 4; o.data[k] = s[0] / (f * f); o.data[k + 1] = s[1] / (f * f); o.data[k + 2] = s[2] / (f * f); o.data[k + 3] = 255; } return o; };
const mssim = (p, q) => { try { return ssim({ data: p.data, width: p.width, height: p.height }, { data: q.data, width: q.width, height: q.height }).mssim; } catch { return 1; } };
// Отметки на снимке: красная заливка зон и рамки.
function mark(png, f, Z = [], rects = []) { const o = new PNG({ width: png.width, height: png.height }); png.data.copy(o.data);
  for (const z of Z) for (const j of z.pts) { const x = (j % (png.width / f | 0)) * f, y = ((j / (png.width / f | 0)) | 0) * f; for (let b = 0; b < f; b++) for (let a = 0; a < f; a++) { const k = ((y + b) * png.width + x + a) * 4; o.data[k] = 255; o.data[k + 1] = o.data[k + 1] >> 2; o.data[k + 2] = o.data[k + 2] >> 2; } }
  for (const r of rects) { if (!r) continue; const [x0, y0, x1, y1] = r.map((v, i) => Math.max(0, Math.min(i % 2 ? png.height - 1 : png.width - 1, v)));
    for (let t = 0; t < 3; t++) { for (let x = x0; x <= x1; x++) for (const y of [y0 + t, y1 - t]) { const k = (y * png.width + x) * 4; o.data[k] = 255; o.data[k + 1] = 40; o.data[k + 2] = 200; }
      for (let y = y0; y <= y1; y++) for (const x of [x0 + t, x1 - t]) { const k = (y * png.width + x) * 4; o.data[k] = 255; o.data[k + 1] = 40; o.data[k + 2] = 200; } } }
  return PNG.sync.write(o); }
const save = (name, buf) => { if (out) fs.writeFileSync(path.join(out, name), buf); };

// --npm-dir node_modules: three.js и другие пакеты с CDN (jsdelivr, unpkg) отдаются из своей папки — проверка без сети и без случайных обрывов.
const npm = opt('--npm-dir') || process.env.VISUAL_NPM_DIR, CDN = /^https:\/\/(cdn\.jsdelivr\.net\/npm|unpkg\.com)\//;
const fromNpm = async r => { const m = r.request().url().match(/\/(?:npm\/)?((?:@[^/]+\/)?[^/@]+)@[^/]+\/([^?#]*)/), f = m && path.join(npm, m[1], m[2]);
  if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ path: f, headers: { 'content-type': /\.m?js$/.test(f) ? 'text/javascript' : 'application/octet-stream', 'access-control-allow-origin': '*' } }); return r.continue(); };
// Старт как у игрока, но по игровым часам: 2 с заставки, затем до 4 нажатий «Играть» (или в центр), после каждого 0,6 с игры.
// Время в игре не зависит от скорости машины — поэтому «было» и «стало» сравнимы, а прогоны повторяются.
async function begin(page) {
  await advance(page, 2000, 10).catch(() => {});
  if (opt('--start')) { await page.locator(opt('--start')).first().click({ timeout: 8000, force: true }).catch(() => {}); await advance(page, 600, 20).catch(() => {}); return; }
  for (let i = 0; i < 4; i++) {
    const p = await page.evaluate(re => { const R = new RegExp(re, 'i');
      for (const el of document.querySelectorAll('button,a,[role=button],[onclick],div,span')) { const s = (el.innerText || el.getAttribute('aria-label') || el.id || '').trim(); if (!s || s.length > 40 || !R.test(s)) continue;
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width < 8 || r.height < 8 || cs.visibility === 'hidden' || +cs.opacity < .05 || r.bottom < 0 || r.top > innerHeight) continue; return [r.x + r.width / 2, r.y + r.height / 2]; } return null; }, START.source).catch(() => null);
    if (p) await page.mouse.click(...p).catch(() => {}); else if (i < 2) await page.mouse.click(195, 470).catch(() => {}); else break;
    await advance(page, 600, 20).catch(() => {});
  }
}
// ---- один движок ----
const [file, hash] = A[0].split('#'), srv = await serve(file), url = srv.url + (hash ? '#' + hash : '');
async function run(name) {
  const pw = playwright(), T = pw[name], T0 = Date.now(), tm = {}; let br;
  try { br = await T.launch(name === 'chromium' ? { ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--no-sandbox'] } : {}); }
  catch (e) { return { skip: `${name} не запустился: ` + e.message.split('\n')[0] }; }
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: name === 'chromium', hasTouch: true, locale: 'en-US' });
  await ctx.addInitScript(() => { window.__realRaf = window.requestAnimationFrame.bind(window); }); await ctx.addInitScript(CLOCK, 7); await ctx.addInitScript(VPROBE);
  if (npm) await ctx.route(CDN, fromNpm);
  const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
  // Перед снимком — два настоящих кадра браузера (часы игры при этом стоят): иначе тяжёлая игра может отдать старый кадр или ждать снимка минуту.
  const shot = async () => { await page.evaluate(() => new Promise(r => window.__realRaf ? __realRaf(() => __realRaf(r)) : r())).catch(() => {}); // Снимок принимается, когда два подряд совпали байт в байт: часы игры стоят, значит, картинка обязана быть неподвижной — иначе это ещё не дорисованный кадр.
    let a = await page.screenshot({ animations: 'disabled', caret: 'hide', timeout: 120000 });
    for (let i = 0; i < 4; i++) { const b = await page.screenshot({ animations: 'disabled', caret: 'hide', timeout: 120000 }); if (b.equals(a)) break; a = b; }
    return decode(a); };
  const step = async (ms, dt = 1000 / 60) => { await advance(page, ms, 1000 / dt); await page.evaluate(() => window.__vis.errors()).catch(() => {}); };
  try { await page.goto(url, { waitUntil: 'load', timeout: 90000 }); } catch (e) { await br.close(); return { fatal: 'игра не открылась: ' + e.message.split('\n')[0] }; }
  // Старт как у игрока: часы идут, пока бот ищет кнопку «Играть» и тапает.
  await begin(page);
  await step(1000, 100); await shot(); // первый снимок у тяжёлых игр долгий — делаем его заранее, в счёт не идёт
  const scanA = await page.evaluate(() => window.__vis.scan()).catch(() => null);
  // Едем/идём: держим «вперёд» (клавиши), палец на левом краю — так камера двигается, а рябь и сбитые предметы проявляются.
  const keys = ['KeyW', 'ArrowUp']; for (const k of keys) await page.keyboard.down(k).catch(() => {});
  await step(3000, 100); // разгон крупным шагом (10 кадров в секунду): тяжёлая игра на программной видеокарте иначе идёт минутами
  const scanB = await page.evaluate(() => window.__vis.scan()).catch(() => null);
  await step(7.3, 7.3); // уйти с круглого времени: события «каждые 0,1 с» не должны попасть ровно на границу
  // 1) Один и тот же момент три раза: время стоит, картинка обязана совпасть.
  const still = [await shot()]; for (let i = 0; i < 2; i++) { await page.evaluate(() => window.__clock.step(0.001, 0.001)); still.push(await shot()); }
  tm.start = Math.round((Date.now() - T0) / 1000);
  // 2) Ряд кадров ровно через 1/60 секунды, «вперёд» всё ещё нажато.
  const F = []; for (let i = 0; i < FRAMES; i++) { await step(1000 / 60); F.push(await shot()); }
  for (const k of keys) await page.keyboard.up(k).catch(() => {});
  const probe = await page.evaluate(() => ({ c2: window.__vis.c2 || 0, glErr: window.__vis.glErr, shaderFails: window.__vis.shaderFails, lost: window.__vis.lost, gl: window.__vis.ctx.length, three: window.__vis.scenes.size,
    info: [...window.__vis.renderers].map(r => ({ calls: r.info.render.calls, triangles: r.info.render.triangles })) })).catch(() => null);
  // рамки дублей на экране
  const rect = async (sc, b) => page.evaluate(([s, bb]) => window.__vis.toScreen(s, bb), [sc, b]).catch(() => null);
  const R = { engine: name, errors: errs.slice(0, 5), probe, findings: {} };
  const f = 2, SL = still.map(p => luma(p, f)), FL = F.map(p => luma(p, f)), w = SL[0].w, h = SL[0].h, TH = 40;
  { const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = +[0, 1, 2].some(c => Math.abs(SL[1].C[c][i] - SL[0].C[c][i]) > TH || Math.abs(SL[2].C[c][i] - SL[0].C[c][i]) > TH);
    const z = zones(m, w, h); R.stillPct = z.pct; R.findings.still = z.zones.slice(0, 3).map(q => q.box.map(v => v * f)); if (z.pct > 0) save(`still-${name}.png`, mark(still[0], f, z.zones)); }
  // Мигание: точка в каком-то цвете 5 раз за ряд из 20 кадров резко меняется туда-обратно (через 1–2 кадра). Плавное движение так не умеет.
  { const m = new Uint8Array(w * h), best = new Uint8Array(w * h), lit = FL.map((x, t) => t > 0 && gain(FL[t - 1], x) !== 1); R.lightJumps = lit.filter(Boolean).length;
    for (let c = 0; c < 3; c++) { const rev = new Uint8Array(w * h), prev = new Int8Array(w * h), gap = new Uint8Array(w * h);
      for (let t = 1; t < FL.length; t++) { if (lit[t]) continue; const A1 = FL[t].C[c], A0 = FL[t - 1].C[c]; for (let i = 0; i < w * h; i++) { const d = A1[i] - A0[i], s = d > TH ? 1 : d < -TH ? -1 : 0; gap[i]++;
        if (s) { if (prev[i] && s !== prev[i] && gap[i] <= 2) rev[i]++; prev[i] = s; gap[i] = 0; } } }
      for (let i = 0; i < w * h; i++) { if (rev[i] >= REV) m[i] = 1; if (rev[i] > best[i]) best[i] = rev[i]; } }
    R.shimmerCurve = [2, 3, 4, 5, 6, 7, 8].map(k => zones(best.map(v => +(v >= k)), w, h).pct);
    const z = zones(m, w, h);
    R.shimmerPct = z.pct; R.findings.shimmer = z.zones.slice(0, 3).map(q => q.box.map(v => v * f)); if (z.pct > 0) save(`shimmer-${name}.png`, mark(F[0], f, z.zones)); }
  { const FS = F.map(p => small(p)), FSL = FS.map(p => luma(p, 1)), S = []; for (let i = 0; i + 1 < F.length; i++) S.push(mssim(FS[i], FS[i + 1])); const sp = FL.map(spread), bad = [];
    for (let i = 1; i + 1 < F.length; i++) { const a = S[i - 1], b = S[i], c = mssim(FS[i - 1], FS[i + 1]);
      // Почти ровный кадр между нормальными: тёмный — пустой кадр (глич), светлый — вспышка (выстрел, молния, удар), её не судим.
      const flat = sp[i].std < 0.35 * Math.min(sp[i - 1].std, sp[i + 1].std), black = flat && sp[i].mean < 24 && sp[i - 1].std > 8 && sp[i + 1].std > 8;
      if (flat && sp[i].mean > Math.max(sp[i - 1].mean, sp[i + 1].mean) + 25) continue;
      const sa = structure(FSL[i - 1], FSL[i]), sb = structure(FSL[i], FSL[i + 1]), sc = structure(FSL[i - 1], FSL[i + 1]);
      const broken = (sa < 0.2 && sb < 0.2 && sc > Math.max(sa, sb) + 0.25) || (a < 0.6 && b < 0.6 && c > Math.max(a, b) + 0.25 && sa < 0.6);
      if (black || broken) bad.push({ i, kind: black ? 'пустой кадр' : 'битый кадр', ssim: [a, b, c].map(v => +v.toFixed(2)) }); }
    R.glitches = bad.length; R.ssimSeries = S.map(v => +v.toFixed(3)); R.structSeries = FSL.slice(1).map((x, i) => +structure(FSL[i], x).toFixed(2)); R.findings.glitch = bad; R.ssim = { min: +Math.min(...S).toFixed(3), median: +S.slice().sort((x, y) => x - y)[S.length >> 1].toFixed(3) };
    if (bad.length && out) { const g = bad[0].i, ws = F[g].width, hs = F[g].height, o = new PNG({ width: ws * 3, height: hs });
      for (let k = 0; k < 3; k++) PNG.bitblt(F[g - 1 + k], o, 0, 0, ws, hs, ws * k, 0); save(`glitch-${name}.png`, PNG.sync.write(o)); } }
  // Дубли и z-fighting по сцене three.js; копия поверх старого — сравнение до и после езды.
  R.three = !!(scanB && (scanB.list.length || scanB.inst.length)); R.objects = scanB ? scanB.list.length : 0; if (process.env.VISUAL_DEBUG) { R.debugScan = scanB; R.injected = await page.evaluate(() => window.__injected).catch(() => null); }
  if (R.three) { const by = new Map(); for (const o of scanB.list) { const k = o.scene + '|' + o.geo + '|' + o.mx; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
    const dupes = [], zf = [], parked = [];
    for (const g of by.values()) { if (g.length < 2) continue; if (g.length > 3) { parked.push({ name: g[0].name, n: g.length }); continue; }
      const same = new Map(); for (const o of g) same.set(o.key, (same.get(o.key) || 0) + 1);
      for (const [, n] of same) if (n > 1) dupes.push({ name: g[0].name, n, box: g[0].box, scene: g[0].scene });
      const sol = g.filter(o => o.solid); if (same.size > 1 && sol.length > 1 && new Set(sol.map(o => o.key)).size > 1 && sol.some((o, i) => sol.some((q, j) => j > i && o.key !== q.key && (o.side === q.side || o.side === '2' || q.side === '2')))) zf.push({ name: g.map(o => o.name).join(' + '), box: g[0].box, scene: g[0].scene }); }
    for (const q of scanB.inst) if (q.count <= 3) dupes.push({ name: q.name + ' (экземпляры)', n: q.count, box: q.box, scene: q.scene }); else parked.push({ name: q.name + ' (экземпляры)', n: q.count });
    const copies = []; if (scanA) { const old = new Map(scanA.list.map(o => [o.id, o])), now = new Set(scanB.list.map(o => o.id));
      const stay = scanB.list.filter(o => old.has(o.id) && old.get(o.id).mx === o.mx), fresh = scanB.list.filter(o => !old.has(o.id));
      const cross = (a, b) => a && b && a[0] <= b[3] && b[0] <= a[3] && a[1] <= b[4] && b[1] <= a[4] && a[2] <= b[5] && b[2] <= a[5];
      for (const n of fresh) { const o = stay.find(s => s.key === n.key && s.scene === n.scene && s.mx !== n.mx && cross(s.box, n.box)); if (o && now.has(o.id)) copies.push({ name: n.name, box: n.box, scene: n.scene, old: o.box }); } }
    R.dupes = dupes.reduce((s, d) => s + d.n - 1, 0); R.zfight = zf.length; R.copies = copies.length; R.findings.dupes = dupes.slice(0, 5); R.findings.zfight = zf.slice(0, 5); R.findings.copies = copies.slice(0, 5); R.parked = parked.slice(0, 5);
    if (out && (dupes.length || zf.length || copies.length)) { const rs = []; for (const d of [...dupes, ...zf, ...copies]) { rs.push(await rect(d.scene, d.box)); if (d.old) rs.push(await rect(d.scene, d.old)); } save(`dupes-${name}.png`, mark(F[F.length - 1], f, [], rs)); }
  } else { R.dupes = R.zfight = R.copies = null; }
  R.glErrors = probe ? Object.values(probe.glErr).reduce((s, v) => s + v, 0) : 0; R.glErrorCodes = probe && probe.glErr; R.shaderFails = probe ? probe.shaderFails : 0;
  save(`frame-${name}.png`, PNG.sync.write(F[F.length - 1]));
  R.blank = spread(FL[FL.length - 1]).std < 2;
  tm.frames = Math.round((Date.now() - T0) / 1000);
  // webgl-lint — отдельный заход, только Chromium, только в полной проверке (он медленный: проверяет каждый вызов).
  if (name === 'chromium' && !quick && !has('--no-lint') && probe && probe.gl) {
    if (!lintFile) R.lintSkip = 'webgl-lint не установлен: npm i webgl-lint@1.11.4'; else {
      const c2 = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await c2.addInitScript(CLOCK, 7); await c2.addInitScript({ path: lintFile }); if (npm) await c2.route(CDN, fromNpm); await c2.addInitScript(LINTCFG);
      const p2 = await c2.newPage(), L = new Set(); p2.on('console', m => { if (m.type() === 'error' && /WebGL|GL_|INVALID|gl\.|uniform|attrib|texture|shader|program|NaN|undefined/i.test(m.text())) L.add(m.text().replace(/\s+/g, ' ').slice(0, 220)); });
      let tid; const budget = new Promise((_, no) => { tid = setTimeout(() => no(new Error('не уложился в 150 с — для тяжёлой игры запустить отдельно: portal.mjs --lint')), 150000); }); budget.catch(() => {});
      try { await Promise.race([budget, (async () => { await p2.goto(url, { waitUntil: 'load', timeout: 90000 }); await advance(p2, 1000, 5); await p2.mouse.click(195, 470).catch(() => {}); await advance(p2, 600, 10); // webgl-lint проверяет каждый вызов и медленный: первых кадров хватает
        R.lintOn = await p2.evaluate(() => !!window.__lintOn); R.lint = R.lintOn ? L.size : null; R.lintMessages = [...L].slice(0, 6); })()]); } catch (e) { R.lintSkip = 'webgl-lint оборвался: ' + e.message.split('\n')[0]; }
      clearTimeout(tid); await c2.close().catch(() => {}); } }
  tm.total = Math.round((Date.now() - T0) / 1000); R.seconds = tm; await br.close(); return R;
}

const runs = []; for (const e of engines) { const r = await run(e.trim()).catch(err => ({ fatal: 'игра упала или зависла у бота: ' + String(err.message || err).split('\n')[0] })); runs.push(r); if (r.fatal) { console.error(`${e}: ${r.fatal}`); srv.close(); process.exit(2); } }
srv.close();
const ok = runs.filter(r => !r.skip), metrics = {};
if (!ok.length) { console.error('Ни один движок не запустился: ' + runs.map(r => r.skip).join('; ')); process.exit(2); }
if (ok.every(r => r.blank || !(r.probe && (r.probe.gl || r.probe.c2)))) { console.error('НЕ ПРОВЕРЕНО: игра у бота не нарисовала картинку (нет WebGL/Canvas или пустой экран). Дать --start "#кнопка", --npm-dir для CDN или проверить doctor.mjs.' + (ok[0].errors.length ? '\nошибки страницы: ' + ok[0].errors.join(' | ') : '')); process.exit(2); }
for (const k of Object.keys(LIMITS)) { const v = ok.map(r => r[k]).filter(v => v != null); metrics[k] = v.length ? Math.max(...v) : null; }
let bad = 0; const lines = [];
console.log(`ВИЗУАЛЬНАЯ ПРОВЕРКА — ${A[0]} (${quick ? 'быстрая' : 'полная'})`);
for (const r of runs) console.log(r.skip ? `SKIP ${r.skip}` : `     ${r.engine}: WebGL ${r.probe?.gl ? 'да' : 'нет'}, сцен three.js ${r.probe?.three ?? 0}, SSIM соседних кадров мин ${r.ssim?.min} / медиана ${r.ssim?.median}${r.errors.length ? ', ошибки страницы: ' + r.errors.length : ''}`);
for (const k of Object.keys(LIMITS)) {
  const v = metrics[k]; if (v == null) { lines.push(`SKIP ${NAMES[k]}: ${k === 'lint' ? (ok.find(r => r.lintSkip)?.lintSkip || (quick ? 'только в полной проверке' : 'нет WebGL')) : 'нет сцены three.js — проверять нечего'}`); continue; }
  const over = v > LIMITS[k], old = over && base && base[k] != null && base[k] > LIMITS[k] && v <= base[k] * 1.1 + (k.endsWith('Pct') ? 0.05 : 0);
  if (over && !old) bad++;
  const where = ok.filter(r => r[k] > LIMITS[k]).map(r => r.engine).join(', ');
  lines.push(`${!over ? 'OK  ' : old ? 'OLD ' : 'FAIL'} ${NAMES[k]}: ${v} (лимит ${LIMITS[k]}${base && base[k] != null ? ', было ' + base[k] : ''})${over ? ` [${where}] → recipes.md#${RECIPE[k]}` : ''}${old ? ' — старый долг, не хуже прежнего' : ''}`);
}
for (const l of lines) console.log(l);
for (const r of ok) { const F = r.findings || {};
  for (const d of F.dupes || []) console.log(`     дубль: ${d.name} ×${d.n}`); for (const d of F.zfight || []) console.log(`     z-fighting: ${d.name}`); for (const d of F.copies || []) console.log(`     копия поверх старого: ${d.name}`);
  for (const g of F.glitch || []) console.log(`     ${r.engine}: ${g.kind} №${g.i} (SSIM ${g.ssim.join(' / ')})`); if (r.glErrors) console.log(`     ${r.engine}: коды ошибок WebGL ${JSON.stringify(r.glErrorCodes)}`);
  for (const m of r.lintMessages || []) console.log('     lint: ' + m); }
if (out) console.log(`снимки: ${out}/frame-*.png${bad ? ', находки обведены в still-/shimmer-/glitch-/dupes-*.png' : ''}`);
const report = { target: A[0], mode: quick ? 'quick' : 'full', metrics, limits: LIMITS, runs };
for (const r of runs) for (const f of Object.values(r.findings || {})) if (Array.isArray(f)) for (const z of f) delete z.pts;
if (out) fs.writeFileSync(path.join(out, 'visual.json'), JSON.stringify(report, null, 1));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(report, null, 1));
console.log(bad ? `ИТОГ: FAIL (${bad})` : 'ИТОГ: PASS');
process.exit(bad ? 1 : 0);
