// ЗВУК ЭФФЕКТОВ. Только записи из папки sounds/ (звуки владельца из «Небесного пилота»), без синтеза.
// Разовый звук — слои записей с разной высотой. Поток (огонь, пыль, вода) — короткие перекрывающиеся
// кусочки записи: каждый раз другое место и высота, поэтому нет слышной петли.
// const snd = createSound({ files: {boom1: 'sounds/boom1.mp3', ...} }); fx.sound = snd; (в кнопке) snd.unlock();
export const GAIN = { gun1: .8, gun2: .8, gun3: .8, gun4: .8, heavy: .9, massive: 1, bite: 1, boom1: .9, boom2: .9, boom3: .9, bubble: .7, clink: .6, descend: 1, energy: .55, glitch: .35, hurt: .45, motor: .8, thunder: .7, wreck: .8 };

export function createSound({ files = {}, sounds, ctx = null, volume = 1, voices = 22, ref = 9, clock = null, random = Math.random } = {}) {
  const rr = (r, d) => r == null ? d : Array.isArray(r) ? r[0] + (r[1] - r[0]) * random() : r;
  const buf = {}, last = {}, lastPick = {}, loops = new Set(), lis = { x: 0, y: 0, z: 0, rx: 1, rz: 0, on: false };
  let ac = ctx, master, slowF, muted = false, live = 0, silent = null, ready = null, paused = false, scale = 1, seenT = -1, seenAt = 0; const why = new Set();
  const stats = { played: 0, skipped: 0, missing: 0, peakVoices: 0 };
  const T = () => clock ? clock() : ac.currentTime;

  function chain() {
    master = ac.createGain(); master.gain.value = muted ? 0 : volume;
    slowF = ac.createBiquadFilter(); slowF.type = 'lowpass'; slowF.frequency.value = 6500; slowF.Q.value = .5; // мягкий верх, замедление глушит сильнее
    const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 200; low.gain.value = -1.5;
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.knee.value = 22; cp.ratio.value = 3.2; cp.attack.value = .006; cp.release.value = .25;
    // Динамик телефона не играет низ: убираем неслышное (<36 Гц) и мягко насыщаем — удар слышен по обертонам
    const end = ac.createGain(); end.gain.value = 1.45; const sub = ac.createBiquadFilter(); sub.type = 'highpass'; sub.frequency.value = 36; const sat = ac.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 2.6) / 1.5; } sat.curve = c; sat.oversample = '2x';
    master.connect(sub).connect(sat).connect(slowF).connect(low).connect(cp).connect(end).connect(ac.destination);
  }
  const bytes = async (v) => { // data: или base64 раскодируем сами: fetch(data:) на части площадок запрещён
    if (v instanceof ArrayBuffer) return v.slice(0);
    if (typeof v === 'string' && (v.startsWith('data:') || (v.length > 400 && !v.includes('.')))) { const s = atob(v.slice(v.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
    const r = await fetch(v); if (!r.ok) throw new Error(v); return r.arrayBuffer();
  };
  function load() { return ready || (ready = Promise.all(Object.entries(files).map(async ([k, v]) => { try { const ab = await bytes(v); buf[k] = await new Promise((ok, no) => { const p = ac.decodeAudioData(ab, ok, no); p && p.catch && p.catch(no); }); } catch (e) { stats.missing++; } }))); }
  function wav() { const n = 4000, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }

  const pick = (s) => { if (!Array.isArray(s)) return s; let k, i = 0; do k = s[(random() * s.length) | 0]; while (k === lastPick[s] && s.length > 1 && ++i < 6); return lastPick[s] = k; }; // одна запись не звучит дважды подряд
  function place(p) { // громкость и сторона по положению относительно камеры
    if (!lis.on || !p) return [1, 0]; const x = p.x - lis.x, y = p.y - lis.y, z = p.z - lis.z, d = Math.hypot(x, y, z) || 1;
    return [1 / (1 + Math.pow(d / ref / 1.6, 2)), Math.max(-.7, Math.min(.7, (x * lis.rx + z * lis.rz) / d * .8))];
  }
  function voice(y, vol, pan, t0, grain) {
    const k = pick(y.s), b = buf[k]; if (!b || vol < .004) return; if (live >= voices + (grain ? 0 : 10)) { stats.skipped++; return; }
    const s = ac.createBufferSource(), g = ac.createGain(), rate = rr(y.r, 1) * scale, v = vol * rr(y.v, 1) * (GAIN[k] || 1) * .5 * (.92 + random() * .16);
    s.buffer = b; const from = Math.min(b.duration * .95, rr(y.from, 0)), dur = Math.min((b.duration - from) / Math.min(rate, rate * (y.glide || 1)), rr(y.dur, 9)), a = Math.min(rr(y.in, .004), dur * .5), out = Math.min(rr(y.out, Math.min(.12, dur * .4)), dur - a);
    s.playbackRate.setValueAtTime(rate, t0); if (y.glide) s.playbackRate.linearRampToValueAtTime(rate * y.glide, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.setValueAtTime(v, t0 + dur - out); g.gain.linearRampToValueAtTime(0, t0 + dur);
    let n = s; const nodes = [s, g]; for (const [q, type] of [['hp', 'highpass'], ['lp', 'lowpass']]) if (y[q]) { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = rr(y[q]); f.Q.value = .6; n.connect(f); n = f; nodes.push(f); }
    n.connect(g); let o = g; if (pan && ac.createStereoPanner) { o = ac.createStereoPanner(); o.pan.value = pan; g.connect(o); nodes.push(o); } o.connect(master);
    live++; stats.played++; stats.peakVoices = Math.max(stats.peakVoices, live);
    s.onended = () => { live--; for (const q of nodes) q.disconnect(); }; s.start(t0, from); s.stop(t0 + dur + .02);
  }
  const spec = (name, rec) => { let q = rec && rec.sound !== undefined ? rec.sound : name, i = 0; while (typeof q === 'string' && i++ < 5) q = sounds[q]; if (q) return q; if (rec && rec.sound === undefined) return sounds[fallback(rec)]; return null; };
  // Новый рецепт без своего звука не молчит: звук подбирается по его слоям
  function fallback(r) { const L = r.layers || [], j = JSON.stringify(L); if (r.stream) return j.includes('flame') ? 'groundFire' : j.includes('"drop"') ? 'waterFan' : j.includes('"solid"') ? 'gravel' : 'dustTrail'; if (j.includes('bolt')) return 'electric'; if ((r.shake || 0) > .3) return 'explosion'; if (r.light) return 'smallBlast'; if (j.includes('"drop"')) return 'splashSmall'; if (j.includes('"solid"')) return 'stoneChips'; return 'softPuff'; }

  const api = {
    stats, get context() { return ac; }, get loaded() { return Object.keys(buf); }, get running() { return !!ac && ac.state === 'running' && !paused; }, get paused() { return paused; }, get muted() { return muted; }, get loops() { return loops.size; },
    has: (name, rec) => !!spec(name, rec),
    // Звать на click, touchend, pointerup, keydown — каждый раз. На iPhone pointerdown не считается разрешением.
    unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      // Касание = страницу видно. Приложения теряют сигнал «снова видна», и без этой строки звук молчит навсегда
      if (!document.hidden) why.delete('hidden'); paused = why.size > 0;
      const wall = performance.now(); // iPhone иногда говорит «running», а часы звука стоят: пересоздаём
      if (ac && !ctx && !paused && ac.state === 'running') { if (ac.currentTime === seenT && wall - seenAt > 700) { try { ac.close(); } catch (e) {} ac = null; master = null; live = 0; for (const k in last) delete last[k]; for (const h of loops) h.next.fill(0); } }
      if (!ac) ac = new C(); if (!master) chain(); seenT = ac.currentTime; seenAt = wall;
      if (ac.state !== 'running' && !paused) { const q = ac.resume(); q && q.catch && q.catch(() => {}); try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {} }
      try { if (!silent) { silent = new Audio(wav()); silent.loop = true; silent.setAttribute('playsinline', ''); } if (silent.paused && !muted) { const q = silent.play(); q && q.catch(() => {}); } } catch (e) {} // переводит iPhone в режим «медиа»: слышно при беззвучном переключателе
      load();
    },
    prepare() { if (!master) chain(); return load(); },
    mute(v = !muted) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : volume, ac.currentTime, .05); if (silent) { if (v) silent.pause(); else silent.play().catch(() => {}); } return muted; },
    // Пауза игры, меню, реклама, скрытая вкладка
    pause(v, reason = 'menu') { v ? why.add(reason) : why.delete(reason); v = paused = why.size > 0; if (!ac) return; if (v) { ac.suspend(); silent && silent.pause(); } else { ac.resume(); silent && !muted && silent.play().catch(() => {}); } },
    listener(cam) { if (lis.flat) return; const e = cam.matrixWorld.elements; lis.on = !cam.isOrthographicCamera; lis.x = e[12]; lis.y = e[13]; lis.z = e[14]; const l = Math.hypot(e[0], e[2]) || 1; lis.rx = e[0] / l; lis.rz = e[2] / l; },
    // Для вида сверху: точка, которую слушаем (игрок)
    listenAt(x, z, height = 8) { lis.on = lis.flat = true; lis.x = x; lis.y = height; lis.z = z; lis.rx = 1; lis.rz = 0; },
    play(name, p, o = {}, rec) {
      if (!ac || !master || muted || paused) return; const q = spec(name, rec); if (!q || !q.hit) return; const t = T();
      if (t - (last[name] ?? -9) < (q.gate ?? .07)) return; last[name] = t;
      const [vol, pan] = q.flat ? [1, 0] : place(p), k = vol * Math.min(1.35, Math.sqrt(o.power || 1) * (.6 + .4 * Math.min(2, o.scale || 1))), low = Math.pow(o.scale || 1, -.18);
      for (const y of q.hit) for (let i = 0; i < (y.n || 1); i++) voice({ ...y, r: rr(y.r, 1) * low * (.95 + random() * .1) }, k, pan, t + rr(y.at, 0) + i * rr(y.step, 0));
    },
    // Обломок ударился о землю: движок эффектов заранее знает когда и где
    impact(shape, size, p, delay, speed) {
      const q = sounds['land_' + shape]; if (!ac || !master || muted || paused || !q) return; const [vol, pan] = place(p), t = T() + delay, k = vol * Math.min(1, speed / 7) * Math.min(1.4, .45 + size * 2);
      for (const y of q.hit) voice({ ...y, r: rr(y.r, 1) * Math.pow(Math.max(.05, size) / .2, -.16) }, k, pan, t);
    },
    // Поток: h.p — точка, h.speed — м/с (у следов громкость от скорости)
    loop(name, rec, o = {}) { const q = spec(name, rec); if (!q) return null; const h = { q, o, p: null, speed: null, k: 0, on: true, next: (q.grain || []).map(() => 0), stop() { h.on = false; } }; if (q.hit) h.first = () => api.play(name, h.p, o, rec); loops.add(h); return h; },
    update(dt, timeScale = 1) {
      if (!ac || !master) return; const t = T(); scale = .55 + .45 * timeScale; slowF.frequency.setTargetAtTime(timeScale < .95 ? 1100 : 6500, t, timeScale < .95 ? .04 : .3);
      for (const h of loops) {
        if (h.first && h.p) { h.first(); h.first = null; }
        const w = h.on && h.p ? (h.q.byspeed && h.speed != null ? Math.min(1, h.speed / 5) : 1) : 0; h.k += (w - h.k) * Math.min(1, dt * (h.on ? 6 : 4));
        if (!h.on && h.k < .03) { loops.delete(h); continue; } if (muted || paused || h.k < .02) continue;
        const [vol, pan] = h.q.flat ? [1, 0] : place(h.p);
        h.q.grain.forEach((y, i) => { if (h.next[i] < t) h.next[i] = t; let g = 0; while (h.next[i] < t + Math.max(.12, dt * 2) && g++ < 6) { voice(y, vol * h.k * Math.min(1.3, h.o.scale || 1), pan, h.next[i] + .01, true); h.next[i] += rr(y.every, .2); } });
      }
    },
    clear() { loops.clear(); },
  };
  if (ctx) chain();
  return api;
}
