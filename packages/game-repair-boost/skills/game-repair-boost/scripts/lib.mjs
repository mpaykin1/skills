// Общие помощники: поиск Playwright, маленький сервер, датчик внутри игры, бот-игрок.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

export function need(name) {
  const roots = [process.cwd() + '/', import.meta.url];
  try { roots.push(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() + '/x.js'); } catch {}
  for (const r of roots) { try { return createRequire(r)(name); } catch {} }
  return null;
}
export function playwright() {
  const p = need('playwright') || need('playwright-core');
  if (!p) { console.error('Нет Playwright. Поставить: npm i -g playwright && npx playwright install chromium webkit'); process.exit(2); }
  return p;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.css': 'text/css', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
export async function serve(target) {
  if (/^https?:\/\//.test(target)) return { url: target, local: null, close() {} };
  let file = path.resolve(target);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { console.error('Нет файла: ' + target); process.exit(2); }
  const root = path.dirname(file);
  const srv = http.createServer((q, s) => {
    let p; try { p = path.join(root, decodeURIComponent(q.url.split('?')[0])); } catch { s.writeHead(400); return s.end(); }
    if (q.url === '/favicon.ico') { s.writeHead(204); return s.end(); }
    if (!(p + path.sep).startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(s);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}/${encodeURIComponent(path.basename(file))}`, local: file, close() { srv.closeAllConnections?.(); srv.close(); } };
}

// Короткие имена, которые бывают заняты страницей-площадкой. Неудаляемые, как `var` в чужом скрипте.
export const BUSY = () => { for (const n of ['t', 'P', 'g', 'W', 'H', 'S', 'T', 'a', 'b', 'c', 'e', 'n', 'x', 'y']) try { Object.defineProperty(window, n, { value: 0, writable: true, enumerable: true, configurable: false }); } catch {} };

// Датчик: ставится до кода игры, считает работу видеокарты, процессора, звука. Игру не меняет.
export const PROBE = seed => {
  if (seed) { let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const S = window.__doc = { armed: false, frames: [], js: [], gaps: [], live: { tex: 0, buf: 0, prog: 0 }, compiled: 0, audio: { ctx: [], started: 0, ended: 0, conn: 0 }, lights: 0, lamp: {}, shadow: false, lost: 0, timers: 0, rafPerFrame: 0, canvas2d: 0 };
  const fresh = () => ({ draws: 0, tris: 0, buf: 0, tex: 0, cpu: 0, seg: [0], c2: 0, grad: 0, js: 0, raf: 0 });
  let cur = fresh(), last = 0;
  const raf = window.requestAnimationFrame.bind(window);
  // Сколько мс процессора ест сама игра за кадр (без ожидания видеокарты) — на программной видеокарте это единственное честное время.
  window.requestAnimationFrame = cb => raf(ts => { const a = performance.now(); cur.raf++; try { return cb(ts); } finally { cur.js += performance.now() - a; } });
  const tick = n => {
    if (S.armed) { cur.off = Object.values(S.lamp).filter(Boolean).length; if (S.frames.length < 20000) S.frames.push(cur); if (last) S.gaps.push(n - last); }
    last = n; cur = fresh(); raf(tick);
  };
  raf(tick);
  const tri = (m, c, i = 1) => (m === 4 ? c / 3 : m === 5 || m === 6 ? Math.max(0, c - 2) : 0) * i;
  const size = d => d == null ? 0 : typeof d === 'number' ? 0 : d.byteLength || 0;
  const texBytes = a => { for (const x of a) if (x && typeof x === 'object' && 'width' in x && !ArrayBuffer.isView(x)) return (x.width || 0) * (x.height || 0) * 4; for (const x of a) if (ArrayBuffer.isView(x)) return x.byteLength; return 0; };
  const wrap = (P, name, fn) => { const o = P && P[name]; if (!o) return; P[name] = function (...a) { try { fn.call(this, a); } catch {} return o.apply(this, a); }; };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue; const P = C.prototype;
    const d = n => a => { cur.draws++; cur.seg[cur.seg.length - 1]++; cur.tris += n(a); };
    wrap(P, 'drawArrays', d(a => tri(a[0], a[2]))); wrap(P, 'drawElements', d(a => tri(a[0], a[1])));
    wrap(P, 'drawArraysInstanced', d(a => tri(a[0], a[2], a[3]))); wrap(P, 'drawElementsInstanced', d(a => tri(a[0], a[1], a[4])));
    wrap(P, 'bindFramebuffer', () => { cur.seg.push(0); });
    const gul = P.getUniformLocation; P.getUniformLocation = function (p, n) { const l = gul.call(this, p, n); if (l) try { l.__n = n; } catch {} return l; };
    const lamp = l => l && l.__n && /^(point|spot|directional)Lights\[\d+\]\.color$/.test(l.__n);
    wrap(P, 'uniform3fv', a => { if (lamp(a[0])) S.lamp[a[0].__n] = +(!a[1][0] && !a[1][1] && !a[1][2]); });
    wrap(P, 'uniform3f', a => { if (lamp(a[0])) S.lamp[a[0].__n] = +(!a[1] && !a[2] && !a[3]); });
    wrap(P, 'bufferData', a => { cur.buf += size(a[1]); }); wrap(P, 'bufferSubData', a => { cur.buf += size(a[2]); });
    wrap(P, 'texImage2D', a => { cur.tex += texBytes(a); }); wrap(P, 'texSubImage2D', a => { cur.tex += texBytes(a); });
    wrap(P, 'createTexture', () => S.live.tex++); wrap(P, 'deleteTexture', a => a[0] && S.live.tex--);
    wrap(P, 'createBuffer', () => S.live.buf++); wrap(P, 'deleteBuffer', a => a[0] && S.live.buf--);
    wrap(P, 'linkProgram', () => { S.live.prog++; if (S.armed) S.compiled++; });
    wrap(P, 'readPixels', () => { cur.cpu++; });
    wrap(P, 'shaderSource', a => {
      const s = String(a[1] || ''); let n = 0;
      for (const k of ['directionalLights', 'pointLights', 'spotLights', 'hemisphereLights', 'rectAreaLights']) n += +((s.match(new RegExp(k + '\\[\\s*(\\d+)\\s*\\]')) || [])[1] || 0);
      S.lights = Math.max(S.lights, n); if (/#define USE_SHADOWMAP/.test(s)) S.shadow = true;
    });
  }
  const C2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  for (const k of ['getImageData', 'putImageData']) wrap(C2, k, () => { cur.cpu++; });
  for (const k of ['drawImage', 'fillRect', 'fill', 'stroke', 'fillText']) wrap(C2, k, () => { cur.c2++; });
  for (const k of ['createLinearGradient', 'createRadialGradient']) wrap(C2, k, () => { cur.grad++; });
  document.addEventListener('webglcontextlost', () => S.lost++, true);
  // Звук: сколько источников запущено и сколько закончилось — утечка видна как растущая разница.
  for (const k of ['AudioContext', 'webkitAudioContext']) { const O = window[k]; if (!O) continue; window[k] = new Proxy(O, { construct(T, a, N) { const c = Reflect.construct(T, a, N === window[k] ? T : N); S.audio.ctx.push(c); return c; } }); }
  if (window.AudioScheduledSourceNode) wrap(AudioScheduledSourceNode.prototype, 'start', function () { S.audio.started++; this.addEventListener('ended', () => S.audio.ended++, { once: true }); });
  if (window.AudioBufferSourceNode && AudioBufferSourceNode.prototype.hasOwnProperty('start')) wrap(AudioBufferSourceNode.prototype, 'start', function () { S.audio.started++; this.addEventListener('ended', () => S.audio.ended++, { once: true }); });
  S.snap = () => ({ heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, tex: S.live.tex, buf: S.live.buf, prog: S.live.prog, voices: S.audio.started - S.audio.ended, dom: document.getElementsByTagName('*').length });
};

export const cap = (p, ms = 5000, v = '__hang') => { let t; return Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => { t = setTimeout(() => r(v), ms); })]).finally(() => clearTimeout(t)); };

export const START = /^\s*[▶►▷]?\s*(играть|начать|старт|новая игра|продолжить|вперёд|в путь|поехали|play|start|new game|begin|continue|go|ok|tap to (start|play).*|нажми.*|коснись.*)\s*[!.…▶►]*\s*$/i;
// Бот-игрок: сначала жмёт кнопку старта, потом джойстик, тапы и клавиши.
export async function startGame(page, sel) {
  if (sel) { await page.locator(sel).first().click({ timeout: 8000, force: true }).catch(e => console.log('  кнопка старта не нажалась: ' + e.message.split('\n')[0])); await page.waitForTimeout(1200); return; }
  for (let i = 0; i < 4; i++) {
    const p = await page.evaluate(re => {
      const R = new RegExp(re, 'i');
      for (const el of document.querySelectorAll('button,a,[role=button],[onclick],div,span,canvas+*')) {
        const s = (el.innerText || el.getAttribute('aria-label') || el.id || '').trim(); if (!s || s.length > 40 || !R.test(s)) continue;
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width < 8 || r.height < 8 || cs.visibility === 'hidden' || +cs.opacity < .05 || r.bottom < 0 || r.top > innerHeight) continue;
        return [r.x + r.width / 2, r.y + r.height / 2];
      } return null;
    }, START.source).catch(() => null);
    const v = page.viewportSize();
    if (p) await page.mouse.click(...p).catch(() => {}); else if (i < 2) await page.mouse.click(v.width / 2, v.height * .55).catch(() => {}); else break;
    await page.waitForTimeout(900);
  }
}
export async function play(page, seconds, { cdp = null, onStep = null } = {}) {
  const v = page.viewportSize(), end = Date.now() + seconds * 1000; let i = 0;
  const jx = v.width * .2, jy = v.height * .8;
  const touch = (type, pts) => cdp ? cap(cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts })) : Promise.resolve();
  while (Date.now() < end) {
    const a = i * 1.1, k = ['KeyW', 'KeyD', 'KeyS', 'KeyA', 'ArrowUp', 'ArrowRight', 'Space', 'ArrowLeft'][i % 8];
    if (await cap(page.keyboard.down(k), 9000) === '__hang') return 'hang';
    await touch('touchStart', [{ x: jx, y: jy, id: 1 }]);
    for (let s = 1; s <= 4; s++) { await touch('touchMove', [{ x: jx + Math.cos(a) * 14 * s, y: jy + Math.sin(a) * 14 * s, id: 1 }]); await page.waitForTimeout(60); }
    if (onStep && await onStep(i) === 'hang') return 'hang';
    await touch('touchEnd', []);
    await cap(page.keyboard.up(k));
    const tx = v.width * (.3 + .6 * ((i * .37) % 1)), ty = v.height * (.25 + .5 * ((i * .61) % 1));
    if (cdp) { await touch('touchStart', [{ x: tx, y: ty, id: 2 }]); await touch('touchEnd', []); } else await cap(page.mouse.click(tx, ty));
    await page.waitForTimeout(250); i++;
  }
}

// Виртуальные часы: игра идёт кадр за кадром по команде бота. Медленная видеокарта бота больше не портит время, а 30, 60 и 144 кадра в секунду можно сравнить честно.
// Ставить ДО игры: ctx.addInitScript(CLOCK, seed); двигать: await advance(page, миллисекунды, fps).
export const CLOCK = seed => {
  if (window.__clock) return; const T0 = Date.now(), C = window.__clock = { now: 0, q: new Map(), raf: new Map(), id: 1 }, RD = Date;
  if (seed) { let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  performance.now = () => C.now; window.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [T0 + C.now])); } static now() { return T0 + C.now; } };
  const add = (f, ms, every, a) => { const id = C.id++; C.q.set(id, { f, at: C.now + Math.max(every ? 1 : 0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0, a }); return id; }, real = window.setTimeout.bind(window);
  window.setTimeout = (f, ms, ...a) => add(typeof f === 'function' ? f : () => (0, eval)(f), ms, false, a); window.setInterval = (f, ms, ...a) => add(f, ms, true, a); window.clearTimeout = window.clearInterval = id => { C.q.delete(id); };
  window.requestAnimationFrame = f => { const id = C.id++; C.raf.set(id, f); return id; }; window.cancelAnimationFrame = id => { C.raf.delete(id); };
  const safe = (f, a) => { try { f(...a); } catch (e) { real(() => { throw e; }, 0); } };
  C.step = async (ms, dt) => { for (const end = C.now + ms; C.now < end - 1e-6;) { const to = Math.min(end, C.now + dt); let n = 0;
    for (;;) { let k = null, b = null; for (const [i, t] of C.q) if (t.at <= to && (!b || t.at < b.at)) { k = i; b = t; } if (!b || n++ > 5000) break; C.now = Math.max(C.now, b.at); if (b.every) b.at += b.every; else C.q.delete(k); safe(b.f, b.a); }
    C.now = to; const L = [...C.raf.values()]; C.raf.clear(); for (const f of L) safe(f, [C.now]); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } };
};
export const advance = async (page, ms, fps = 60) => { for (let t = 0; t < ms; t += 250) await page.evaluate(([a, d]) => window.__clock.step(a, d), [Math.min(250, ms - t), 1000 / fps]); };
