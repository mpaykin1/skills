// ===== ЗВУК: тот же низкий банк, что в «Живой груз · Ветхий» (38 записей, верх срезан на 1,9 кГц) =====
// Каждое событие — не меньше 4 фраз, одна фраза два раза подряд не играет. Звона и писка нет.
const SND = (() => {
  const B = typeof SOUND_BANK !== 'undefined' ? SOUND_BANK : {};
  let ac = null, master = null, bufs = {}, voices = 0, muted = false, quiet = '', lis = { p: V(), r: V(1, 0, 0) }, sil = null;
  const last = {}, gateAt = {};
  const rr = (a) => Array.isArray(a) ? a[0] + Math.random() * (a[1] - a[0]) : a;
  const PENT = [.75, .84, 1, 1.12, 1.26];
  const l = (s, v, r, o) => ({ s, v, r, ...o });
  const SCR = ['scr1', 'scr2', 'scr3', 'scr4', 'scr5', 'scr6'], TAPE = ['tape1', 'tape2', 'tape3'], GL = ['gl1', 'gl2', 'gl3', 'gl4'], CREAK = ['creak1', 'creak2', 'creak3'];
  // фразы места: тело удара + характер + материал + пыль. 4 фразы с разной высотой и ритмом
  function phr(body, char, mat, dust, seed) {
    let s = seed * 9301 + 49297; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280, p = (a) => a[R() * a.length | 0];
    const out = [];
    for (let i = 0; i < 4; i++) {
      const k = PENT[(i * 2 + seed) % 5], h = [l(body[i % body.length], 1, [k * .62, k * .7]), l('sub', .8, [.78 + .05 * i, .86 + .05 * i], { at: .03 + .02 * i })];
      const beats = [[0, .09], [0, .06, .15], [0, .12], [0, .05, .1, .22]][i];
      for (const b of beats) h.push(l(p(char), .55 * (b ? .75 : 1), [.55 + .1 * R(), .7 + .12 * R()], { at: .02 + b, dur: [.2, .5], out: .08, lp: 1500 }));
      h.push(l(p(mat), .5, [.55, .8], { at: .12 + .1 * R(), dur: [.25, .6], out: .12, lp: 1400 }));
      h.push(l(dust, .3, [.7, .9], { at: .25, dur: [.6, 1], in: .05, out: .35, lp: 1300 }));
      out.push(h);
    }
    return out;
  }
  const EV = {
    ice: { alts: phr(['boomk', 'door', 'low', 'thump'], CREAK, ['sheet', 'rust2', 'cloth'], 'vdust', 1) },
    asphalt: { alts: phr(['boomk', 'sub', 'thump', 'door'], ['box', 'knok2', 'door'], CREAK, 'vin1', 2) },
    window: { alts: phr(['door', 'low', 'thump', 'box'], ['pot', 'knok1', 'latch', 'knok3'], ['box', 'knok2'], 'vdust', 3) },
    wall: { alts: phr(['boomk', 'sub', 'door', 'boomk'], ['box', 'knok2', 'knok1'], ['rust1', 'cloth'], 'vin2', 4) },
    roof: { alts: phr(['door', 'boomk', 'low', 'thump'], ['sheet', 'creak2', 'creak3'], ['cloth', 'rust2'], 'vdust', 5) },
    bridge: { alts: phr(['boomk', 'low', 'door', 'sub'], ['creak1', 'chain', 'sheet', 'latch'], ['box', 'knok2'], 'vin1', 6) },
    manhole: { alts: phr(['boomk', 'thump', 'low', 'door'], ['pot', 'sheet', 'latch'], ['rust1', 'vstat'], 'vstat', 7) },
    snow: { alts: phr(['boomk', 'thump', 'low', 'sub'], ['cloth', 'rust2', 'rust1'], ['cloth', 'knok2'], 'vdust', 8) },
    wreck: { alts: phr(['door', 'boomk', 'low', 'thump'], ['creak1', 'sheet', 'scr4', 'latch'], ['chain', 'pot'], 'vin2', 9) },
    grave: { alts: phr(['sub', 'door', 'boomk', 'thump'], ['box', 'knok3', 'knok1'], ['rust2', 'cloth'], 'vin1', 10) },
    wagon: { alts: phr(['boomk', 'door', 'sub', 'low'], ['creak1', 'sheet', 'chain'], ['box', 'knok2'], 'vdust', 11) },
    barrel: { alts: phr(['thump', 'boomk', 'low', 'door'], ['pot', 'sheet', 'latch'], ['tape2', 'rust1'], 'vstat', 12) },
    tunnel: { alts: phr(['boomk', 'sub', 'door', 'low'], ['gl2', 'gl4', 'sheet', 'pot'], ['rust2', 'cloth'], 'vstat', 13) },
    grab: { gate: .3, alts: [[l('creak3', .9, [.5, .6]), l('cloth', .7, [.6, .7]), l('chain', .4, [.55, .65], { at: .12 })], [l('creak1', .9, [.5, .58]), l('rust2', .6, [.55, .7], { dur: .5 }), l('k808b', .6, [.7, .8])], [l('creak2', .9, [.45, .55]), l('cloth', .7, [.5, .6], { at: .06 }), l('sheet', .4, [.5, .55], { at: .2, out: .2 })], [l('creak3', .9, [.62, .7]), l('low', .7, [.7, .8]), l('rust1', .5, [.5, .6], { at: .1 })]] },
    squeeze: { gate: .45, alts: [[l('sheet', .7, [.42, .5], { dur: .5, out: .2 }), l('creak1', .6, [.5, .6], { at: .05 })], [l('pot', .6, [.45, .52]), l('creak2', .6, [.45, .55], { at: .08 }), l('door', .4, [.6, .7])], [l('chain', .5, [.5, .6]), l('creak3', .7, [.5, .6]), l('box', .4, [.55, .65], { at: .15 })], [l('sheet', .6, [.5, .56], { dur: .4 }), l('latch', .5, [.5, .6], { at: .1 }), l('creak1', .5, [.42, .5])]] },
    crunch: { gate: .3, alts: [[l('sheet', .9, [.4, .46], { dur: .9, out: .4 }), l('boomk', .7, [.8, .9]), l('chain', .6, [.5, .6], { at: .1 }), l('creak1', .6, [.42, .5], { at: .2 })], [l('pot', .8, [.42, .48]), l('door', .7, [.6, .7]), l('creak2', .7, [.4, .48], { at: .12 }), l('box', .5, [.5, .6], { at: .3 })], [l('sheet', .8, [.46, .52]), l('latch', .7, [.45, .55], { at: .05 }), l('low', .7, [.7, .8]), l('creak3', .6, [.5, .6], { at: .25 })], [l('chain', .8, [.42, .5]), l('sheet', .7, [.5, .56], { at: .08 }), l('k808b', .7, [.6, .7]), l('creak1', .7, [.38, .44], { at: .3 })]] },
    whoosh: { gate: .25, alts: [[l('rust2', .7, [.5, .6], { in: .1, dur: .6, out: .3 }), l('tape3', .35, [.55, .6])], [l('cloth', .8, [.45, .55], { in: .08, dur: .4 }), l('rust1', .5, [.45, .55], { at: .05 })], [l('rust2', .8, [.42, .5], { in: .15, dur: .7, out: .35 }), l('cloth', .5, [.6, .7], { at: .2 })], [l('rust1', .7, [.5, .6], { in: .1, dur: .5 }), l('tape1', .3, [.5, .55], { at: .1 })]] },
    land: { gate: .2, alts: [[l('door', 1, [.7, .8]), l('boomk', .8, [.85, .95]), l('sheet', .5, [.55, .62], { at: .04 })], [l('box', 1, [.6, .7]), l('sub', .8, [.8, .9]), l('chain', .4, [.5, .6], { at: .1 })], [l('thump', 1, [.7, .78]), l('door', .7, [.55, .62], { at: .05 }), l('pot', .4, [.45, .5], { at: .12 })], [l('boomk', 1, [.75, .85]), l('box', .7, [.5, .58], { at: .06 }), l('creak2', .4, [.5, .55], { at: .15 })]] },
    clang: { gate: .2, alts: [[l('sheet', 1, [.42, .46], { dur: 1.1, out: .5 }), l('boomk', .7, [.9, 1])], [l('pot', 1, [.4, .44], { dur: .9, out: .4 }), l('door', .6, [.7, .8])], [l('sheet', .9, [.38, .42], { dur: 1.2, out: .6 }), l('latch', .5, [.5, .55], { at: .08 })], [l('pot', .9, [.36, .4], { dur: 1, out: .5 }), l('thump', .7, [.7, .8])]] },
    steam: { gate: .8, alts: [[l('vstat', .7, [.5, .6], { in: .1, dur: 1.4, out: .5, lp: 900 }), l('rust1', .5, [.45, .55], { dur: .8 })], [l('vstat', .7, [.45, .5], { in: .2, dur: 1.6, out: .6, lp: 800 }), l('rust2', .5, [.5, .6])], [l('rust1', .6, [.4, .5], { in: .2, dur: 1, out: .4 }), l('vstat', .5, [.55, .6], { dur: 1.2, lp: 900 })], [l('vstat', .8, [.4, .46], { in: .1, dur: 1.5, out: .6, lp: 850 }), l('cloth', .4, [.5, .6], { at: .3 })]] },
    water: { gate: .6, alts: [[l('rust2', .7, [.5, .6], { dur: .9 }), l('vdust', .4, [.6, .7], { dur: .8 })], [l('cloth', .6, [.5, .6]), l('rust2', .6, [.45, .5], { at: .2, dur: .8 })], [l('rust1', .6, [.42, .5], { dur: .9 }), l('vdust', .4, [.5, .6])], [l('rust2', .7, [.4, .46], { dur: 1 }), l('cloth', .4, [.6, .7], { at: .25 })]] },
    spark: { gate: .3, alts: [[l('gl2', .6, [.55, .65]), l('k808b', .4, [.8, .9])], [l('gl4', .6, [.5, .6]), l('latch', .4, [.5, .55])], [l('gl1', .5, [.45, .5]), l('gl3', .4, [.45, .5], { at: .07 })], [l('gl4', .6, [.42, .48]), l('low', .4, [.8, .9])]] },
    hurt: { gate: .08, alts: [[l('cloth', .8, [.55, .65]), l('thump', .6, [.7, .8])], [l('rust2', .7, [.5, .6], { dur: .3 }), l('low', .6, [.8, .9])], [l('cloth', .7, [.45, .55]), l('k808b', .6, [.6, .7])], [l('rust1', .6, [.5, .6], { dur: .3 }), l('thump', .6, [.6, .7])]] },
    tear: { gate: .3, alts: [[l('scr4', .5, [.55, .65]), l('sub', 1, [.75, .85]), l('creak2', .7, [.5, .6], { at: .05 })], [l('scr6', .45, [.5, .6]), l('boomk', .9, [.8, .9]), l('cloth', .7, [.5, .6])], [l('tape1', .45, [.55, .6]), l('sub', 1, [.7, .8]), l('creak3', .7, [.6, .7])], [l('scr2', .45, [.5, .6]), l('door', .8, [.6, .7]), l('rust2', .6, [.5, .6], { at: .1 })]] },
    nitro: { gate: .3, alts: [[l('boomk', .9, [.8, .9]), l('tape3', .45, [.6, .7]), l('vstat', .4, [.6, .7], { dur: .8, lp: 900 })], [l('sub', .9, [.85, .95]), l('tape3', .45, [.7, .8]), l('rust1', .5, [.6, .7])], [l('k808', .9, [.7, .8]), l('tape3', .4, [.55, .6]), l('vdust', .4, [.6, .7], { dur: .9 })], [l('boomk', .9, [.7, .8]), l('tape3', .45, [.65, .72]), l('cloth', .5, [.5, .6], { at: .1 })]] },
    boom: { gate: .15, alts: [[l('boomk', 1, [.7, .8]), l('sub', 1, [.65, .75], { at: .03 }), l('tape2', .35, [.6, .7], { at: .3 }), l('vin1', .35, [.8, .9], { at: .2, dur: 1.2, out: .5 })], [l('sub', 1, [.6, .7]), l('door', .8, [.5, .6], { at: .04 }), l('vdust', .4, [.6, .7], { at: .15, dur: 1 }), l('sheet', .4, [.4, .45], { at: .3, dur: .8 })], [l('boomk', 1, [.6, .66]), l('k808', .8, [.7, .78]), l('tape1', .3, [.55, .6], { at: .35 }), l('vin2', .4, [.8, .9], { at: .2, dur: 1.3, out: .5 })], [l('sub', 1, [.7, .78]), l('boomk', .8, [.55, .62], { at: .05 }), l('chain', .4, [.45, .5], { at: .25 }), l('vstat', .35, [.6, .7], { at: .2, dur: 1, lp: 900 })]] },
    retract: { gate: .6, alts: [[l('rust2', .6, [.4, .5], { dur: .9, out: .4 }), l('creak3', .5, [.45, .55])], [l('cloth', .6, [.4, .5]), l('creak1', .5, [.4, .46], { at: .2 })], [l('rust1', .5, [.4, .46], { dur: .8 }), l('creak2', .5, [.4, .45], { at: .1 })], [l('rust2', .6, [.36, .42], { dur: 1, out: .5 }), l('k808b', .4, [.55, .6], { at: .3 })]] },
    heart: { gate: .5, alts: [[l('thump', .35, [.55, .6]), l('thump', .25, [.52, .56], { at: .22 })], [l('thump', .32, [.5, .55]), l('thump', .22, [.48, .52], { at: .24 })], [l('thump', .34, [.57, .62]), l('thump', .24, [.53, .57], { at: .2 })], [l('thump', .3, [.52, .58]), l('thump', .22, [.5, .54], { at: .23 })]] },
    flick: { gate: .5, alts: [[l('latch', .5, [.5, .6]), l('gl3', .3, [.45, .5])], [l('knok3', .5, [.5, .6]), l('gl1', .3, [.45, .5])], [l('latch', .4, [.45, .5]), l('gl2', .3, [.5, .55])], [l('knok1', .4, [.5, .55]), l('gl4', .3, [.45, .5])]] },
  };
  // выстрел пушки машины — голос из кода игры (LOWV.gunVoice), 4+ фраз без повтора подряд
  if (typeof LOWV !== 'undefined') { const g = LOWV.gunVoice({ seed: 17, kind: 'shot', ele: 'metal', rate: 3, big: 0 }); EV.shot = { gate: g.gate, alts: g.alts }; }
  else EV.shot = { gate: .07, alts: [[l('low', 1, [.9, 1]), l('box', .5, [.7, .9])], [l('thump', 1, [.9, 1]), l('knok2', .5, [.7, .9])], [l('k808b', 1, [.9, 1]), l('sheet', .4, [.7, .8])], [l('low', 1, [.8, .9]), l('latch', .4, [.7, .8])]] };

  function silentLoop() { // iPhone: беззвучный зацикленный <audio>, чтобы звук шёл при выключенном звонке
    try {
      const n = 800, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 16000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
      sil = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); sil.loop = true; sil.setAttribute('playsinline', ''); sil.play().catch(() => {});
    } catch (e) {}
  }
  function unlock() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      const f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), cp = ac.createDynamicsCompressor();
      f1.type = f2.type = 'lowpass'; f1.frequency.value = f2.frequency.value = 2300; cp.threshold.value = -16; cp.ratio.value = 3.5; cp.knee.value = 12;
      master = ac.createGain(); master.gain.value = muted ? 0 : .95; master.connect(f1); f1.connect(f2); f2.connect(cp); cp.connect(ac.destination);
      for (const k in B) { try { const s = atob(B[k]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); ac.decodeAudioData(u.buffer, (x) => { bufs[k] = x; }, () => {}); } catch (e) {} }
      silentLoop();
    }
    if (ac.state !== 'running' && !quiet) ac.resume().catch(() => {});
    if (sil && sil.paused) sil.play().catch(() => {});
  }
  function layer(y, t0, gm, pan) {
    let s = y.s; if (Array.isArray(s)) s = s[Math.random() * s.length | 0];
    const b = bufs[s]; if (!b || voices > 22) return;
    for (let k = 0; k < (y.n || 1); k++) {
      const at = t0 + (y.at || 0) + k * rr(y.step || .12), src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = b; const rate = rr(y.r || 1); src.playbackRate.value = rate;
      const off = y.from ? rr(y.from) * b.duration : 0, full = (b.duration - off) / rate, dur = Math.min(full, y.dur != null ? rr(y.dur) : full);
      const vol = (y.v == null ? .5 : y.v) * ((typeof LGAIN !== 'undefined' && LGAIN[s]) || .4) * gm, fi = y.in || .004, fo = Math.min(y.out || .03, dur * .5);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + fi); g.gain.setValueAtTime(vol, Math.max(at + fi, at + dur - fo)); g.gain.linearRampToValueAtTime(0, at + dur);
      let node = src, f = null; if (y.lp) { f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = y.lp; src.connect(f); node = f; }
      node.connect(g); let p = null;
      if (ac.createStereoPanner) { p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(master); } else g.connect(master);
      src.start(at, off); src.stop(at + dur + .02); voices++;
      src.onended = () => { voices--; try { src.disconnect(); g.disconnect(); f && f.disconnect(); p && p.disconnect(); } catch (e) {} };
    }
  }
  const tmp = V();
  return {
    unlock, EV,
    play(name, pos, gain = 1) {
      const e = EV[name]; if (!e || !ac || muted || quiet || ac.state !== 'running') return;
      const now = ac.currentTime; if (gateAt[name] && now < gateAt[name]) return; gateAt[name] = now + (e.gate || .1);
      let i = Math.random() * e.alts.length | 0; if (e.alts.length > 1 && i === last[name]) i = (i + 1) % e.alts.length; last[name] = i;
      let gm = gain, pan = 0; if (pos) { tmp.copy(pos).sub(lis.p); const d = tmp.length(); gm *= 1 / (1 + d * .045); pan = Math.max(-.8, Math.min(.8, tmp.dot(lis.r) / (d + 4))); }
      for (const y of e.alts[i]) layer(y, now + .01, gm, pan);
    },
    listen(cam) { lis.p.copy(cam.position); lis.r.set(1, 0, 0).applyQuaternion(cam.quaternion); },
    mute(m) { muted = m; if (master) master.gain.value = m ? 0 : .95; },
    get muted() { return muted; },
    pause(on, why = 'x') { quiet = on ? why : ''; if (!ac) return; if (on) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); },
    get ready() { return !!ac && Object.keys(bufs).length > 30; },
  };
})();
