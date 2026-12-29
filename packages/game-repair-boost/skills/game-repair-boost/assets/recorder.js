// ЗАПИСЬ ИГРЫ ЖИВОГО ЧЕЛОВЕКА → повтор ботом (watch.mjs --replay). Вставить ПЕРВЫМ скриптом в <head> проверочной копии; в сданную игру не класть.
// Включается адресом с #rec или строкой window.REC_PLAY = 1 перед ним (в артефакте адрес не меняется). Игрок играет, жмёт красную точку — запись копируется, её присылают в чат. Личного в ней нет: время и места касаний.
(() => {
  if (location.hash !== '#rec' && !window.REC_PLAY) return;
  const seed = 1 + (Math.random() * 1e9 | 0); let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const E = [], t = () => Math.round(performance.now()), p = n => Math.round(n * 1e4) / 1e4; let b;
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(k, e => { if (e.target === b || (k === 'pointermove' && E.length && E.at(-1)[1] === 'pointermove' && t() - E.at(-1)[0] < 40)) return; E.push([t(), k, p(e.clientX / innerWidth), p(e.clientY / innerHeight), e.pointerId, e.pointerType]); }, true);
  for (const k of ['keydown', 'keyup']) addEventListener(k, e => { if (!e.repeat) E.push([t(), k, e.code, e.key]); }, true);
  addEventListener('DOMContentLoaded', () => { b = document.createElement('button'); b.setAttribute('aria-label', 'Остановить запись'); b.style.cssText = 'position:fixed;z-index:99999;left:50%;top:max(6px,env(safe-area-inset-top));width:40px;height:40px;margin-left:-20px;border:3px solid #fff;border-radius:50%;background:#e33;touch-action:manipulation'; document.documentElement.append(b);
    b.onclick = async () => { const text = JSON.stringify({ v: 1, seed, w: innerWidth, h: innerHeight, touch: navigator.maxTouchPoints > 0, lang: navigator.language, end: t(), e: E }); try { await navigator.clipboard.writeText(text); b.style.background = '#2c6'; } catch { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;z-index:99999;inset:15% 8%;font:14px monospace;user-select:text'; document.documentElement.append(a); a.select(); } }; });
})();
