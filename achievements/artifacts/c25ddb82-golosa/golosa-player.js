/* golosa-player.js — проигрыватель реплик из банка скилла «golosa». Без библиотек, ~4 КБ.
 * const G = Golosa.create({ bank: 'voices/bank.json' });   // или сам объект bank
 * G.play('storozh')            → Promise, когда реплика договорена
 * G.say('kolodec')             → случайная реплика этого голоса, не та же, что в прошлый раз
 * G.stop(); G.level()          → 0..1 громкость сейчас (для свечения иконки говорящего)
 * Формат: ogg там, где браузер уверенно его играет, иначе mp3; нет ogg-файла — сам берёт mp3. opt.format — задать вручную.
 * Звук на iPhone: разблокировка на click/touchend/pointerup/keydown (не pointerdown),
 * audioSession='playback' и беззвучный зацикленный <audio> — слышно и в беззвучном режиме.
 */
(function (root) {
  'use strict';
  function silentWav() {
    var n = 11025, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = function (o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  function create(opt) {
    opt = opt || {};
    var S = { ctx: null, master: null, an: null, bank: null, base: '', buf: {}, cur: null, last: {}, keep: null, vol: opt.volume == null ? 0.9 : opt.volume, played: 0 };
    var iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var a = document.createElement('audio'), ext = opt.format || (!iOS && a.canPlayType && a.canPlayType('audio/ogg; codecs="opus"') === 'probably') ? 'ogg' : 'mp3';
    var ready = (typeof opt.bank === 'string'
      ? fetch(opt.bank).then(function (r) { return r.json(); }).then(function (b) { S.base = opt.bank.replace(/[^/]*$/, ''); return b; })
      : Promise.resolve(opt.bank)).then(function (b) { S.bank = b; return b; });

    function ctx() {
      if (S.ctx) return S.ctx;
      var AC = root.AudioContext || root.webkitAudioContext; S.ctx = new AC();
      S.master = S.ctx.createGain(); S.master.gain.value = S.vol;
      S.an = S.ctx.createAnalyser(); S.an.fftSize = 256;
      S.master.connect(S.an); S.an.connect(S.ctx.destination);
      return S.ctx;
    }
    function unlock() {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      var c = ctx();
      if (c.state !== 'running') c.resume();
      var s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); s.onended = function () { s.disconnect(); };
      if (!S.keep) { S.keep = new Audio(silentWav()); S.keep.loop = true; S.keep.setAttribute('playsinline', ''); S.keep.volume = 0.01; }
      if (S.keep.paused) { var p = S.keep.play(); if (p && p.catch) p.catch(function () {}); }
    }
    ['click', 'touchend', 'pointerup', 'keydown'].forEach(function (ev) { root.addEventListener(ev, unlock, { capture: true, passive: true }); });
    document.addEventListener('visibilitychange', function () { if (!S.ctx) return; if (document.hidden) S.ctx.suspend(); else S.ctx.resume(); });

    function line(id) { var L = S.bank.lines; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
    function load(ln) {
      if (S.buf[ln.id]) return S.buf[ln.id];
      var get = function (e) { return fetch(S.base + ln[e]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); };
      S.buf[ln.id] = get(ext).catch(function (e) { if (ext === 'mp3') throw e; return get('mp3'); }).then(function (ab) {
        return new Promise(function (ok, bad) { ctx().decodeAudioData(ab, ok, bad); });
      });
      return S.buf[ln.id];
    }
    function stop() { if (S.cur) { try { S.cur.g.gain.setTargetAtTime(0, S.ctx.currentTime, 0.04); S.cur.s.stop(S.ctx.currentTime + 0.2); } catch (e) {} S.cur = null; } }
    function play(id, o) {
      o = o || {};
      return ready.then(function () {
        var ln = line(id); if (!ln) throw new Error('нет реплики ' + id);
        return load(ln).then(function (b) {
          var c = ctx(); if (c.state !== 'running') c.resume();
          if (!o.overlap) stop();
          var s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = o.vol == null ? 1 : o.vol;
          s.connect(g); g.connect(S.master); var me = { s: s, g: g, id: id }; S.cur = me; S.played++;
          if (opt.onStart) opt.onStart(ln);
          return new Promise(function (done) {
            s.onended = function () { s.disconnect(); g.disconnect(); if (S.cur === me) S.cur = null; if (opt.onEnd) opt.onEnd(ln); done(ln); };
            s.start();
          });
        });
      });
    }
    function say(voice, o) {
      return ready.then(function () {
        var L = S.bank.lines.filter(function (l) { return l.voice === voice && (!o || !o.emotion || l.emotion === o.emotion); });
        if (!L.length) throw new Error('нет реплик голоса ' + voice);
        var pick = L[Math.floor(Math.random() * L.length)];
        if (L.length > 1 && pick.id === S.last[voice]) pick = L[(L.indexOf(pick) + 1) % L.length];
        S.last[voice] = pick.id; return play(pick.id, o);
      });
    }
    var lv = new Uint8Array(128);
    function level() { if (!S.an || !S.cur) return 0; S.an.getByteTimeDomainData(lv); var m = 0; for (var i = 0; i < lv.length; i++) m = Math.max(m, Math.abs(lv[i] - 128)); return Math.min(1, m / 70); }
    function preload(ids) { return ready.then(function () { return Promise.all((ids || S.bank.lines.map(function (l) { return l.id; })).map(function (id) { var l = line(id); return l ? load(l).catch(function () {}) : null; })); }); }
    return { ready: ready, unlock: unlock, play: play, say: say, stop: stop, level: level, preload: preload, ext: ext, state: S };
  }
  root.Golosa = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
