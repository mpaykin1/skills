// ===== BOOST LAYER 1.0 — ставится ОТДЕЛЬНЫМ <script> в <head>, ДО кода игры. Рабочий код игры не трогает. =====
// Что делает: закреплённый экран · звук на iPhone · тишина и пауза звука в свёрнутой вкладке · отпускание клавиш
// при потере фокуса · одна ошибка в кадре не замораживает игру · автоподстройка качества (вызвать самому).
// Выключить часть: window.BOOST = { lock:false, audio:false, keys:false, loop:false } перед этим скриптом.
(function () {
  'use strict';
  var o = window.BOOST || {}, B = window.Boost = { version: '1.0', errors: 0 };
  var on = function (k) { return o[k] !== false; };
  var each = function (list, f, cap) { list.split(' ').forEach(function (n) { window.addEventListener(n, f, cap || { capture: true, passive: true }); }); };

  // 1. Экран — жёсткая рамка. Прокрутка остаётся только внутри окон, у которых есть своя прокрутка (меню, дневник).
  if (on('lock')) {
    var css = document.createElement('style');
    css.textContent = 'html,body{position:fixed;inset:0;width:100%;height:100%;margin:0;overflow:hidden;overscroll-behavior:none}canvas{touch-action:none}body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}input,textarea{-webkit-user-select:text;user-select:text}';
    (document.head || document.documentElement).appendChild(css);
    var scrolls = function (el) { for (; el && el !== document.body && el.nodeType === 1; el = el.parentElement) { if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return true; if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true; } return false; };
    document.addEventListener('touchmove', function (e) { if (e.cancelable && !scrolls(e.target)) e.preventDefault(); }, { passive: false });
    ['gesturestart', 'gesturechange'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
    document.addEventListener('contextmenu', function (e) { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
  }

  // 2. Звук. iPhone включает его только внутри касания, а после звонка ставит состояние 'interrupted'.
  if (on('audio')) {
    var list = B.audio = [], mine = new Set();
    ['AudioContext', 'webkitAudioContext'].forEach(function (k) {
      var O = window[k]; if (!O || !window.Proxy) return;
      window[k] = new Proxy(O, { construct: function (T, a, N) { var c = Reflect.construct(T, a, N === window[k] ? T : N); list.push(c); return c; } });
    });
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    var wake = function () { if (document.hidden) return; list.forEach(function (c) { if ((c.state === 'suspended' && !c.__pausedByGame) || c.state === 'interrupted') { mine.delete(c); c.resume().catch(function () {}); } }); };
    // Игра сама поставила звук на паузу (меню «звук выключен») — не будим против её воли.
    var AC = window.BaseAudioContext && window.AudioContext && Object.getPrototypeOf(window.AudioContext.prototype) ? window.AudioContext.prototype : null, mute = false;
    if (AC && AC.suspend) { var s0 = AC.suspend, r0 = AC.resume; AC.suspend = function () { if (!mute) this.__pausedByGame = true; return s0.apply(this, arguments); }; AC.resume = function () { this.__pausedByGame = false; return r0.apply(this, arguments); }; }
    each('touchend pointerup click keydown', wake);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { mute = true; list.forEach(function (c) { if (c.state === 'running') { mine.add(c); c.suspend().catch(function () {}); } }); mute = false; }
      else mine.forEach(function (c) { mine.delete(c); c.resume().catch(function () {}); });
    });
  }

  // 3. Клавиша не залипает, если окно потеряло фокус.
  if (on('keys')) {
    var held = new Map();
    window.addEventListener('keydown', function (e) { if (e.isTrusted) held.set(e.code, e.key); }, true);
    window.addEventListener('keyup', function (e) { held.delete(e.code); }, true);
    var free = function () { var h = Array.from(held); held.clear(); h.forEach(function (k) { (document.activeElement || document.body || document).dispatchEvent(new KeyboardEvent('keyup', { code: k[0], key: k[1], bubbles: true })); }); };
    window.addEventListener('blur', free); document.addEventListener('visibilitychange', function () { if (document.hidden) free(); });
  }

  // 4. Ошибка в кадре: показать её в консоли (не прятать!), но следующий кадр всё равно запустить.
  if (on('loop')) {
    var raf = window.requestAnimationFrame.bind(window), asked = 0, bad = 0;
    window.requestAnimationFrame = function (cb) {
      asked++;
      return raf(function run(t) {
        var before = asked;
        try { cb(t); bad = 0; } catch (e) {
          B.errors++; B.lastError = e; setTimeout(function () { throw e; }, 0);
          if (asked === before && ++bad < 30) window.requestAnimationFrame(cb);
        }
      });
    };
  }

  // 5. Автоподстройка: Boost.quality(function (scale) { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * scale); });
  // Меняет чёткость редко (не чаще раза в 2 с) и ступенями, поэтому картинка не «дышит».
  B.quality = function (apply, opt) {
    opt = opt || {}; var min = opt.min || .6, scale = 1, buf = [], last = 0, wait = 0, ceil = 1;
    (function f(n) {
      requestAnimationFrame(f); var d = n - last; last = n; if (!(d > 0) || d > 400 || document.hidden) { buf.length = 0; return; }
      buf.push(d); if (buf.length < 60) return;
      var m = buf.sort(function (a, b) { return a - b; })[30]; buf = []; if (n < wait) return;
      var next = scale;
      if (m > 26 && scale > min) { ceil = scale; next = Math.max(min, scale * .85); } else if (m < 17.5 && scale < 1 && n > wait + 12000) next = Math.min(1, ceil, scale / .92);
      if (Math.abs(next - scale) > .01) { scale = next; wait = n + 2000; apply(scale); }
    })(0);
    return { get scale() { return scale; } };
  };
})();
