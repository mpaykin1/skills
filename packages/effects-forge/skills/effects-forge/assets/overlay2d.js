// Слой эффектов поверх обычной 2D-игры (Canvas 2D, вид сверху). Координаты — пиксели мира игры.
// const O = createOverlay(T, gameCanvas, { recipes: RECIPES, ppm: 24 });   // 24 пикселя мира = 1 метр
// O.play('explosion', x, y);  в конце кадра игры: O.frame(dt, левыйКрайX, верхнийКрайY, zoom)
import { createFX } from './fx-forge.js';
export function createOverlay(T, game, { recipes, ppm = 24, gain = .62, tilt = .62, ratio = .8, ...rest }) {
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute;pointer-events:none;left:0;top:0'; game.after(canvas);
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false }); renderer.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200); cam.rotation.x = -Math.PI / 2;
  const fx = createFX(T, scene, { renderer, recipes, gain, ...rest }), V = (x, y, h = .3) => new T.Vector3(x / ppm, h, y / ppm);
  // Высота видна как сдвиг вверх по экрану — взрыв «растёт», а не лежит блином
  const lean = new T.Matrix4().set(1, 0, 0, 0, 0, 1, tilt, 0, 0, 0, 1, 0, 0, 0, 0, 1); let w = 0, h = 0, clean = false;
  const conv = (o = {}) => { const q = { ...o }; if (o.angle != null) q.dir = new T.Vector3(Math.cos(o.angle), .05, Math.sin(o.angle)); if (o.toX != null) q.to = V(o.toX, o.toY, o.toH ?? .5); return q; };
  return { fx, canvas, listen: (x, y) => fx.sound && fx.sound.listenAt(x / ppm, y / ppm),
    play: (n, x, y, o) => fx.play(n, V(x, y, o?.h), conv(o)),
    // where() → {x, y, angle}
    start(n, where, o = {}) { const q = conv(o); return fx.start(n, () => { const p = where(); if (!p) return null; if (p.angle != null) q.dir = new T.Vector3(Math.cos(p.angle), .05, Math.sin(p.angle)); return V(p.x, p.y, p.h ?? .06); }, q); },
    frame(dt, x0, y0, zoom = 1) {
      const r = game.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), kx = game.width / (r.width || 1);
      if (W !== w || H !== h) { w = W; h = H; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * ratio); renderer.setSize(W, H, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.style.left = game.offsetLeft + 'px'; canvas.style.top = game.offsetTop + 'px'; }
      fx.update(dt, cam); if (!fx.stats.busy) { if (!clean) { renderer.clear(); clean = true; } return; } clean = false;
      const mw = W * kx / zoom / ppm, mh = H * kx / zoom / ppm; cam.position.set(x0 / ppm + mw / 2, 60, y0 / ppm + mh / 2); cam.left = -mw / 2; cam.right = mw / 2; cam.top = mh / 2; cam.bottom = -mh / 2; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      cam.projectionMatrix.multiply(new T.Matrix4().makeTranslation(0, tilt * 60, 0)).multiply(lean); renderer.render(scene, cam);
    } };
}
