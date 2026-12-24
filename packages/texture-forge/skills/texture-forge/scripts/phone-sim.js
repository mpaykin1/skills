// Имитация слабого телефона для бота: видеокарта не собирает шейдер со слоем из fail и «падает» (теряет контекст) на слое lose.
(() => { const F = window.__SIM || { fail: ['tfLive(m,s);'], lose: 'tfWeather(m,s);' }; const src = new WeakMap(), prg = new WeakMap(); let lost = 0, refused = 0;
  const P = WebGL2RenderingContext.prototype, ss = P.shaderSource, at = P.attachShader, gp = P.getProgramParameter, up = P.useProgram;
  const body = t => t.slice(t.indexOf('TFm tfSurface'));
  P.shaderSource = function (s, t) { src.set(s, t); return ss.call(this, s, t); };
  P.attachShader = function (p, s) { const t = src.get(s) || ''; if (t.includes('TFm tfSurface')) prg.set(p, t); return at.call(this, p, s); };
  P.getProgramParameter = function (p, k) { const t = prg.get(p); if (k === this.LINK_STATUS && t && F.fail.some(f => body(t).includes(f))) { refused++; return false; } return gp.call(this, p, k); };
  P.useProgram = function (p) { const t = p && prg.get(p); if (t && F.lose && lost < 1 && body(t).includes(F.lose)) { lost++; const g = this; setTimeout(() => g.getExtension('WEBGL_lose_context').loseContext(), 60); } return up.call(this, p); };
  window.__SIMLOG = () => ({ lost, refused }); })();
