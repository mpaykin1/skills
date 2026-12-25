/* Кузница звука (sound-forge) v1.0 — выстрелы, артиллерия и бой по seed. Только узлы Web Audio, без библиотек.
 * Эталон: плейлист «Звуки оружия, выстрелы…» (references/ETALON.md). Анатомия: щелчок → тело → механика → пуля → эхо местности → гул.
 * Режим 'low' (по умолчанию, правило meta6 «НИЗКИЕ РАЗНЫЕ ВЫСТРЕЛЫ»): верх срезан 1,7 + 2×2,3 кГц, свиста нет. Режим 'full': как в записи, срез 6,5 кГц (ZVUK п.12).
 *   const sf = SoundForge.create({ mode: 'low' });
 *   button.addEventListener('pointerup', () => sf.unlock());      // iPhone: только touchend / click / pointerup
 *   sf.play('rifle');                                             // каждый раз новый звук, два одинаковых подряд не бывает
 *   sf.play('artillery', { place: 'hills', dist: 0.8, vol: 1 });
 *   const files = await SoundForge.bake({ kinds: ['pistol'], count: 6 }); // готовые WAV для банка (правило «готовые файлы»)
 */
(function (G) {
  'use strict';
  const KINDS = ['pistol', 'rifle', 'sniper', 'heavy', 'shotgun', 'burst', 'range', 'artillery', 'explosion', 'ricochet', 'reload', 'casing', 'battle'];
  const GATE = { pistol: 90, rifle: 120, sniper: 300, heavy: 300, shotgun: 250, burst: 300, range: 400, artillery: 400, explosion: 300, ricochet: 120, reload: 300, casing: 150, battle: 1500 };
  // Место = эхо местности. rt — хвост (с), damp — темнота хвоста (Гц), taps — отражения [время, громкость], wet — доля хвоста
  const PLACES = {
    field: { rt: [0.7, 1.1], damp: [1200, 1800], taps: [0, 2], tt: [0.3, 0.9], tg: [0.08, 0.18], wet: [0.12, 0.22] },
    forest: { rt: [1.0, 1.6], damp: [800, 1200], taps: [0, 1], tt: [0.2, 0.5], tg: [0.05, 0.1], wet: [0.28, 0.4] },
    hills: { rt: [1.1, 1.6], damp: [900, 1400], taps: [2, 4], tt: [0.4, 1.6], tg: [0.12, 0.3], wet: [0.18, 0.3] },
    canyon: { rt: [1.6, 2.4], damp: [900, 1500], taps: [3, 6], tt: [0.25, 1.3], tg: [0.18, 0.38], wet: [0.25, 0.38] },
    city: { rt: [0.6, 1.0], damp: [1600, 2600], taps: [3, 6], tt: [0.04, 0.3], tg: [0.12, 0.3], wet: [0.15, 0.25] },
    room: { rt: [0.3, 0.5], damp: [2200, 3200], taps: [2, 4], tt: [0.012, 0.04], tg: [0.25, 0.45], wet: [0.25, 0.4] },
    bunker: { rt: [1.2, 1.8], damp: [600, 900], taps: [2, 3], tt: [0.03, 0.12], tg: [0.25, 0.4], wet: [0.35, 0.5] }
  };
  const PNAMES = Object.keys(PLACES);
  const BIAS = { // где чаще звучит этот вид (вес ×3)
    pistol: ['city', 'room', 'field'], rifle: ['field', 'forest', 'hills'], sniper: ['hills', 'canyon', 'field'], heavy: ['canyon', 'hills', 'bunker'],
    shotgun: ['forest', 'field', 'room'], burst: ['city', 'forest', 'field'], range: ['field', 'bunker', 'hills'], artillery: ['hills', 'field', 'canyon'],
    explosion: ['city', 'canyon', 'field'], ricochet: ['canyon', 'city', 'room'], reload: ['room', 'bunker', 'field'], casing: ['room', 'city', 'bunker'], battle: ['field', 'hills', 'forest']
  };
  const RG = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // ---------- проект звука (чистые данные) ----------
  function design(kind, seed, o = {}) {
    if (!KINDS.includes(kind)) kind = 'rifle';
    const r = RG(seed * 2654435761 + KINDS.indexOf(kind) * 97 + 7), u = (a, b) => a + (b - a) * r(), pick = a => a[r() * a.length | 0];
    const low = (o.mode || 'low') !== 'full';
    let place = o.place && PLACES[o.place] ? o.place : (r() < 0.6 ? pick(BIAS[kind]) : pick(PNAMES));
    const P = PLACES[place];
    const dist0 = o.dist != null ? o.dist : ({ artillery: u(0.5, 1), battle: u(0.4, 0.9), explosion: u(0.1, 0.6), reload: 0, casing: 0 }[kind] ?? u(0, 0.5));
    const L = []; // слои
    const cap = f => low ? Math.min(f, 1600) : f;
    // n: шум; o: тон. f: фильтры [тип, частота, Q, конечная частота]
    const N = (at, a, d, g, f, extra = {}) => L.push({ t: 'n', at, a, d, g, f, ...extra });
    const O = (at, a, d, g, f0, f1, w, f, extra = {}) => L.push({ t: 'o', at, a, d, g, f0, f1, w, f, ...extra });
    const dl = d => 1800 * Math.pow(0.22, d) + (low ? 0 : 3000 * (1 - d)); // даль темнеет
    // один выстрел: k = калибр 0..1, d = дальность, at = время, g = громкость
    function shot(at, k, d, g, whiz) {
      const near = (1 - d) * (1 - d), lp = dl(d), pre = d * 0.04;
      const cf = low ? u(700, 1500) : u(1600, 4200) * (1 - 0.35 * k);
      N(at + pre, 0.0015, u(0.006, 0.012) + 0.01 * k, g * (0.9 + 0.3 * near) * (low ? 0.55 : 1.4), [['bandpass', cap(cf), u(0.5, 1.1)], ['lowpass', cap(lp + 1500), 0.7]]); // щелчок
      N(at + pre + 0.001, 0.003, u(0.04, 0.08) + 0.12 * k, g * u(0.8, 1.05), [['lowpass', Math.min(u(500, 1300) * (1 - 0.4 * k), lp + 400), 0.8, u(180, 320)]]); // тело: газ
      O(at + pre + 0.002, 0.004, u(0.07, 0.14) + 0.35 * k, g * (0.55 + 0.5 * k), u(95, 150) * (1 - 0.45 * k), u(32, 48) * (1 - 0.3 * k), pick(['sine', 'triangle']), [['lowpass', 500, 0.7]]); // бум
      O(at + pre + 0.002, 0.004, u(0.04, 0.08) + 0.1 * k, g * 0.3, u(230, 380), u(150, 220), 'triangle', [['lowpass', 900, 0.7]]); // обертон 150–600 Гц для телефона
      if (whiz) N(at + pre + u(0.012, 0.05), 0.01, u(0.08, 0.16), g * (low ? 0.16 : 0.22) * near, low ? [['bandpass', u(380, 440), 4, u(220, 260)]] : [['bandpass', u(1150, 1400), 7, u(780, 950)]]); // пуля
    }
    function mech(at, g, n, gap) { // затвор, гильза, щеколда — глухие стуки, без звона
      for (let i = 0; i < n; i++) { const t = at + i * gap * u(0.7, 1.3); N(t, 0.002, u(0.012, 0.03), g * u(0.6, 1), [['bandpass', cap(u(500, 1400)), u(1.2, 3)], ['lowpass', cap(2400), 0.7]]); O(t, 0.002, 0.03, g * 0.35, u(160, 260), u(110, 150), 'triangle', [['lowpass', 700, 0.7]]); }
    }
    function boom(at, k, d, g, roll) { // взрыв / орудие: медленнее атака, саб, раскат
      const lp = dl(d) * 0.6 + 150;
      N(at + d * 0.08, 0.004 + 0.04 * d, u(0.15, 0.3) + 0.2 * k, g, [['lowpass', Math.min(u(500, 900), lp + 200), 0.8, u(120, 200)]]);
      O(at + d * 0.08, 0.006 + 0.02 * d, u(0.5, 0.9) + 0.6 * k, g * (0.8 + 0.4 * k), u(55, 75), u(22, 30), 'sine', [['lowpass', 300, 0.7]]);
      O(at + d * 0.08, 0.006, u(0.12, 0.25), g * 0.35, u(180, 260), u(90, 130), 'triangle', [['lowpass', 600, 0.7]]);
      if (roll) N(at + d * 0.08 + u(0.05, 0.2), u(0.15, 0.4), roll, g * u(0.35, 0.55), [['lowpass', u(140, 260), 0.7], ['lowpass', u(200, 320), 0.7]]); // гул
    }
    function debris(at, g, n, span) { for (let i = 0; i < n; i++) { const t = at + span * Math.pow(r(), 0.7); N(t, 0.002, u(0.02, 0.06), g * u(0.3, 1), [['bandpass', cap(u(250, 900)), u(1, 2.5)]]); } }
    let dur = 1.2, gk = 1;
    switch (kind) {
      case 'pistol': shot(0, u(0, 0.25), dist0, 1, false); if (r() < 0.7) mech(u(0.03, 0.07), 0.18, 1, 0); dur = 0.9; break;
      case 'rifle': shot(0, u(0.3, 0.55), dist0, 1, r() < 0.8); if (r() < 0.5) mech(u(0.25, 0.5), 0.15, 2, u(0.08, 0.14)); dur = 1.4; break;
      case 'sniper': shot(0, u(0.65, 0.9), dist0, 1, true); dur = 2.8; break;
      case 'heavy': shot(0, u(0.8, 1), dist0, 1, false); boom(0.004, 0.5, dist0, 0.7, u(1.2, 2.2)); dur = 3; break;
      case 'shotgun': shot(0, u(0.4, 0.6), dist0, 1, false); N(0.004, 0.004, u(0.08, 0.14), 0.5, [['lowpass', u(800, 1200), 0.7]]); debris(0.02, 0.12, 4 + (r() * 4 | 0), 0.08); if (r() < 0.7) mech(u(0.35, 0.6), 0.22, 2, u(0.1, 0.18)); dur = 1.5; break;
      case 'burst': { const n = 3 + (r() * 6 | 0), gap = u(0.065, 0.14), k = u(0.15, 0.5); let t = 0; for (let i = 0; i < n; i++) { shot(t, k * u(0.9, 1.1), dist0, u(0.75, 1), i === 0 && r() < 0.5); t += gap * u(0.85, 1.2); } dur = t + 1.3; break; }
      case 'range': { const n = 3 + (r() * 5 | 0); let t = 0; for (let i = 0; i < n; i++) { const d = Math.min(1, dist0 + u(0, 0.6)); shot(t, u(0.1, 0.8), d, u(0.6, 1), r() < 0.4); t += u(0.25, 0.9); } dur = t + 1.4; break; }
      case 'artillery': { boom(0, u(0.6, 1), dist0, 1, u(2.5, 4.5)); if (r() < 0.5) boom(u(0.9, 2), u(0.3, 0.7), Math.min(1, dist0 + 0.2), 0.5, u(1.5, 3)); dur = 5; break; }
      case 'explosion': { const v = r(); boom(0, u(0.4, 0.9), dist0, 1, u(0.6, 2.2)); debris(0.06, u(0.15, 0.4), 3 + (r() * 12 | 0), u(0.3, 1.4));
        if (v < 0.35) boom(u(0.15, 0.5), u(0.2, 0.5), Math.min(1, dist0 + u(0, 0.3)), u(0.4, 0.7), u(0.5, 1.2)); // вторичный подрыв
        else if (v < 0.65) N(u(0.3, 0.7), u(0.2, 0.5), u(0.8, 1.6), u(0.25, 0.4), [['lowpass', u(300, 600), 0.7, u(120, 200)]]); // осыпь, обвал
        dur = 2.8; break; }
      case 'ricochet': { const v = r(), t0 = v < 0.4 ? u(0.05, 0.25) : 0; if (v < 0.4) shot(0, u(0.2, 0.6), u(0.5, 0.9), 0.45, false); // далёкий выстрел перед ударом
        const n = r() < 0.3 ? 2 : 1; for (let i = 0; i < n; i++) { const t = t0 + i * u(0.12, 0.3);
          N(t, 0.002, u(0.012, 0.035), 0.6, [['bandpass', cap(u(350, 1100)), u(1.2, 3)]]); O(t, 0.002, u(0.03, 0.08), 0.4, u(160, 340), u(100, 170), pick(['triangle', 'sine']), [['lowpass', 800, 0.7]]);
          N(t + 0.01, 0.01, u(0.1, 0.3), (low ? 0.3 : 0.35) * (i ? 0.6 : 1), low ? [['bandpass', u(800, 1400), u(2, 4), u(300, 520)]] : [['bandpass', u(2000, 3400), u(4, 8), u(900, 1500)]]);
          if (r() < 0.5) debris(t + 0.02, 0.15, 2 + (r() * 4 | 0), u(0.1, 0.3)); } // земля, крошка
        dur = t0 + 1; gk = 0.8; break; }
      case 'reload': { const n = 2 + (r() * 3 | 0); let t = 0; for (let i = 0; i < n; i++) { mech(t, u(0.5, 0.9), 1, 0); t += u(0.09, 0.32); } dur = t + 0.6; gk = 0.7; break; }
      case 'casing': { let t = 0, g = 0.8, gap = u(0.09, 0.16); const n = 2 + (r() * 4 | 0); for (let i = 0; i < n; i++) { N(t, 0.0015, u(0.015, 0.04), g, [['bandpass', low ? u(350, 800) : u(2500, 4200), low ? 2 : 8]]); O(t, 0.0015, 0.03, g * 0.3, u(220, 330), u(180, 220), 'triangle', [['lowpass', 900, 0.7]]); t += gap; gap *= u(0.55, 0.75); g *= u(0.45, 0.7); } dur = t + 0.5; gk = 0.6; break; }
      case 'battle': { N(0, 0.6, 6, 0.35, [['lowpass', u(120, 200), 0.7], ['lowpass', u(160, 260), 0.7]]); // ровный гул
        const n = 4 + (r() * 5 | 0); for (let i = 0; i < n; i++) { const t = u(0, 5.2); if (r() < 0.55) boom(t, u(0.3, 0.9), u(0.55, 1), u(0.35, 0.8), u(1, 2)); else { let tt = t; const m = 2 + (r() * 5 | 0); for (let j = 0; j < m; j++) { shot(tt, u(0.2, 0.5), u(0.6, 1), u(0.25, 0.45), false); tt += u(0.07, 0.16); } } } dur = 7; break; }
    }
    const tapsN = kind === 'casing' || kind === 'reload' ? 0 : Math.round(u(P.taps[0], P.taps[1])) + (kind === 'sniper' ? 2 : 0), taps = [];
    for (let i = 0; i < tapsN; i++) taps.push([u(P.tt[0], P.tt[1]) * (1 + 0.4 * dist0), u(P.tg[0], P.tg[1]) * Math.pow(0.75, i)]);
    const rt = u(P.rt[0], P.rt[1]) * ({ sniper: 1.6, artillery: 1.3, heavy: 1.3, reload: 0.6, casing: 0.6 }[kind] || 1.1);
    const R = { v: 1, kind, seed, mode: low ? 'low' : 'full', place, dist: +dist0.toFixed(3), dur: Math.min(8, Math.max(dur + rt * 0.6, Math.max(...L.map(l => l.at + l.a + l.d)) + rt * 0.9 + 0.25, ...taps.map(x => x[0] + 0.45))), layers: L,
      room: { rt: +rt.toFixed(2), damp: Math.round(u(P.damp[0], P.damp[1]) * (low ? 0.8 : 1.2)), wet: Math.min(0.8, u(P.wet[0], P.wet[1]) * 1.45 * (1 + 0.9 * dist0)), taps },
      cap: low ? [1700, 2300, 2300] : [6500], gk, harm: false };
    R.feat = features(R);
    return R;
  }
  // признаки для сравнения «похоже / не похоже» (0..1)
  function features(R) {
    const L = R.layers, n = L.filter(l => l.t === 'n'), o = L.filter(l => l.t === 'o');
    const avg = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
    const lastAt = Math.max(...L.map(l => l.at));
    return [PNAMES.indexOf(R.place) / 6, R.dist, Math.min(1, R.room.rt / 2.5), R.room.taps.length / 6, Math.min(1, R.room.damp / 3500),
      Math.min(1, avg(n, l => l.f[0][1]) / 3000), Math.min(1, avg(o, l => l.f0) / 300), Math.min(1, avg(n, l => l.d) / 0.5), Math.min(1, L.length / 40), Math.min(1, lastAt / 5)];
  }
  const fdist = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0) / a.length);

  // ---------- выдача без повторов ----------
  function makePicker() {
    const hist = {}, cnt = {};
    return function next(kind, o = {}) {
      const h = hist[kind] || (hist[kind] = []); let best = null, bd = -1;
      for (let k = 0; k < 10; k++) {
        cnt[kind] = (cnt[kind] || 0) + 1;
        const seed = (o.seed != null ? o.seed + k : ((o.base || 1) * 7919 + cnt[kind] * 104729)) >>> 0;
        const R = design(kind, seed, o);
        const d = h.length ? Math.min(...h.map(f => fdist(f, R.feat))) : 1;
        const same = h.length && h[h.length - 1].place === R.place && !o.place; // место не повторяется подряд
        if (d > bd && !same) { bd = d; best = R; }
        if (d >= 0.12 && !same) break;
      }
      if (!best) best = design(kind, ((o.base || 1) * 7919 + cnt[kind] * 104729 + 1) >>> 0, { ...o, place: o.place || PNAMES[(PNAMES.indexOf(h[h.length - 1].place) + 1) % PNAMES.length] });
      best.feat.place = best.place; h.push(best.feat); if (h.length > 12) h.shift();
      best.minDist = +bd.toFixed(3);
      return best;
    };
  }

  // ---------- синтез: только узлы, в OfflineAudioContext ----------
  let NOISE = null; const IRS = new Map();
  function noiseBuf(ctx) { // единственный цикл по сэмплам: 2 с белого шума один раз на всё время
    if (NOISE && NOISE.sampleRate === ctx.sampleRate) return NOISE;
    const n = ctx.sampleRate * 2 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let s = 22222;
    for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; }
    return NOISE = b;
  }
  function offline(n, sr, Off) { const C = Off || G.OfflineAudioContext || G.webkitOfflineAudioContext; return new C(1, n, sr); }
  async function impulse(rt, damp, sr, Off) { // хвост эха рендерят узлы: шум → затухание → темнеющий фильтр
    const key = rt.toFixed(1) + '|' + Math.round(damp / 100) + '|' + sr; if (IRS.has(key)) return IRS.get(key);
    const len = Math.ceil(rt * 1.15 * sr), c = offline(len, sr, Off), s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = noiseBuf(c); s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(damp * 2.2, 0); f.frequency.exponentialRampToValueAtTime(Math.max(80, damp * 0.25), rt);
    g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, 0.006); g.gain.setTargetAtTime(0, 0.006, rt / 6.9);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(0, 0.37); s.stop(len / sr);
    const p = c.startRendering(); IRS.set(key, p); return p;
  }
  function filt(c, from, f) {
    let n = from; for (const [type, fr, q, fe] of f) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = Math.max(20, fr); b.Q.value = q || 0.7; n.connect(b); n = b; f.end = f.end || []; if (fe) f.end.push([b, fe]); }
    return n;
  }
  async function render(R, opt = {}) {
    const sr = opt.sr || 32000, len = Math.ceil(R.dur * sr), c = offline(len, sr, opt.Offline), nb = noiseBuf(c);
    const out = c.createGain(); let tail = out;
    for (const f of R.cap) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = 0.6; tail.connect(b); tail = b; }
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.6; tail.connect(hp);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.15;
    hp.connect(lim); lim.connect(c.destination);
    const dry = c.createGain(); dry.connect(out);
    const wet = c.createGain(); wet.gain.value = R.room.wet; const conv = c.createConvolver(); conv.buffer = await impulse(R.room.rt, R.room.damp, sr, opt.Offline);
    dry.connect(conv); conv.connect(wet); wet.connect(out);
    for (const [t, g] of R.room.taps) { const d = c.createDelay(4); d.delayTime.value = t; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(300, R.room.damp * (1 - t / 3)); const gg = c.createGain(); gg.gain.value = g; dry.connect(d); d.connect(f); f.connect(gg); gg.connect(out); }
    let k = 0;
    for (const l of R.layers) {
      const t = l.at, end = t + l.a + l.d + 0.02; let src;
      if (l.t === 'n') { src = c.createBufferSource(); src.buffer = nb; src.loop = true; src.start(t, (k++ * 0.137) % 1.9); }
      else { src = c.createOscillator(); src.type = l.w; src.frequency.setValueAtTime(l.f0, t); src.frequency.exponentialRampToValueAtTime(Math.max(20, l.f1), t + l.a + l.d * 0.7); src.start(t); }
      src.stop(end);
      const fl = l.f.map(x => x.slice()); const last = filt(c, src, fl);
      for (const [b, fe] of fl.end || []) { b.frequency.setValueAtTime(b.frequency.value, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, fe), t + l.a + l.d); }
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(l.g, t + l.a); g.gain.exponentialRampToValueAtTime(0.0001, t + l.a + l.d); g.gain.setValueAtTime(0, end);
      last.connect(g); g.connect(dry);
    }
    const buf = await c.startRendering();
    const m = measure(buf); buf.sf = { loud: m.loud, peak: m.peak, hi: m.hi, gain: Math.min(4, 0.97 / Math.max(m.peak, 1e-4), Math.pow(10, ((R.gk ? 20 * Math.log10(R.gk) : 0) + TARGET - m.loud) / 20)) };
    return buf;
  }
  const TARGET = -16; // громкость по слуху (кривая ~A), дБ; шумные звуки = диссонанс, в игре ставить ½ от гармоничных
  // громкость по слуху: два ФВЧ ~500 Гц и ФНЧ ~6 кГц (грубая кривая A), самое громкое окно 50 мс. Анализ, а не синтез
  function measure(buf) {
    const d = buf.getChannelData(0), sr = buf.sampleRate, a = Math.exp(-2 * Math.PI * 500 / sr), b = Math.exp(-2 * Math.PI * 6000 / sr), W = sr * 0.05 | 0;
    let x1 = 0, y1 = 0, x2 = 0, y2 = 0, z = 0, acc = 0, n = 0, best = 0, peak = 0, eh = 0, ea = 0, h1 = 0, hx = 0; const ah = Math.exp(-2 * Math.PI * 2000 / sr);
    for (let i = 0; i < d.length; i++) {
      const x = d[i]; const y = a * (y1 + x - x1); x1 = x; y1 = y; const yy = a * (y2 + y - x2); x2 = y; y2 = yy; z = b * z + (1 - b) * yy;
      acc += z * z; if (++n === W) { if (acc / W > best) best = acc / W; acc = 0; n = 0; }
      const hh = ah * (h1 + x - hx); hx = x; h1 = hh; eh += hh * hh; ea += x * x; const p = x < 0 ? -x : x; if (p > peak) peak = p;
    }
    return { loud: 10 * Math.log10(best + 1e-12), peak, hi: ea ? eh / ea : 0 }; // hi — доля энергии выше 2 кГц
  }

  // ---------- проигрыватель: пул готовых звуков, ворота, iPhone ----------
  function create(opts = {}) {
    let ac = null, master = null, comp = null, silent = null, mode = opts.mode || 'low', live = 0, muted = false;
    const next = makePicker(), pool = {}, busy = {}, last = {}, sr = opts.sr || 32000, ready = KINDS.map(() => 0);
    const wav = () => { const n = 4000, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); };
    async function fill(kind, o = {}) {
      const q = pool[kind] || (pool[kind] = []); if (busy[kind]) return busy[kind];
      busy[kind] = (async () => { while (q.length < (o.n || 2)) { const R = next(kind, { mode, base: opts.seed || 1 }); q.push({ R, buf: await render(R, { sr }) }); } })().finally(() => { busy[kind] = null; });
      return busy[kind];
    }
    const api = {
      kinds: KINDS, places: PNAMES, get mode() { return mode; }, get context() { return ac; }, get live() { return live; },
      setMode(m) { mode = m === 'full' ? 'full' : 'low'; for (const k in pool) pool[k].length = 0; },
      // Звать на touchend / click / pointerup — каждый раз. pointerdown на iPhone не считается разрешением
      unlock() {
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
        const C = G.AudioContext || G.webkitAudioContext; if (!C) return;
        if (!ac) { ac = new C(); master = ac.createGain(); master.gain.value = opts.volume ?? 0.9; comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25; master.connect(comp); comp.connect(ac.destination); }
        if (ac.state !== 'running') { const p = ac.resume(); p && p.catch && p.catch(() => {}); try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {} }
        try { if (!silent) { silent = new Audio(wav()); silent.loop = true; silent.setAttribute('playsinline', ''); } if (silent.paused && !muted) { const p = silent.play(); p && p.catch(() => {}); } } catch (e) {}
        if (!api.warm) { api.warm = (async () => { for (const k of opts.prewarm || KINDS) await fill(k, { n: 1 }); })(); }
      },
      mute(v = !muted) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : (opts.volume ?? 0.9), ac.currentTime, 0.05); return muted; },
      // play(kind, {place, dist, vol, pan}) → { R, buf } или null (ворота / лимит голосов)
      async play(kind, o = {}) {
        if (!ac) api.unlock(); if (!ac) return null;
        const now = performance.now(); if (now - (last[kind] || 0) < GATE[kind] || live >= 22) return null; last[kind] = now;
        let item;
        if (o.place || o.dist != null) { const R = next(kind, { mode, place: o.place, dist: o.dist }); item = { R, buf: await render(R, { sr }) }; }
        else { const q = pool[kind] || (pool[kind] = []); if (!q.length) await fill(kind, { n: 1 }); item = q.shift(); fill(kind); }
        const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = item.buf; g.gain.value = item.buf.sf.gain * (o.vol ?? 1);
        let n = g; if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); n = p; }
        s.connect(g); n.connect(master); live++;
        s.onended = () => { live--; s.disconnect(); g.disconnect(); if (n !== g) n.disconnect(); };
        s.start(); return item;
      },
      design: (k, o) => next(k, { mode, ...o }), render: R => render(R, { sr })
    };
    return api;
  }

  // ---------- банк файлов: готовые WAV (правило meta6 «готовые файлы», mp3 делает ffmpeg) ----------
  async function bake({ kinds = KINDS, count = 4, mode = 'low', sr = 32000, seed = 1, Offline } = {}) {
    const next = makePicker(), files = [];
    for (const k of kinds) for (let i = 0; i < count; i++) { const R = next(k, { mode, base: seed }); const buf = await render(R, { sr, Offline }); files.push({ name: `${k}_${String(i + 1).padStart(2, '0')}`, R, buf, wav: toWav(buf, buf.sf.gain) }); }
    return files;
  }
  function toWav(buf, gain = 1) {
    const d = buf.getChannelData(0); let n = d.length; const th = 0.0008 / Math.max(gain, 1e-6); while (n > 1 && Math.abs(d[n - 1]) < th) n--; n = Math.min(d.length, n + (buf.sampleRate * 0.06 | 0)); const fade = buf.sampleRate * 0.05 | 0; // тишину в конце не храним, край плавно гаснет
    const b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, d[i] * gain * Math.min(1, (n - i) / fade))); v.setInt16(44 + i * 2, x * 32767, true); }
    return b;
  }

  const API = { KINDS, PLACES, GATE, design, features, makePicker, render, measure, create, bake, toWav, version: '1.0.0' };
  G.SoundForge = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
