// Размыв склонов каплями. Способ: Sebastian Lague, Hydraulic-Erosion (MIT), переписан с C# на JavaScript.
export function erode(H, w, { rand = Math.random, drops = 5000, inertia = .05, capacity = 4, minCap = .01, erodeK = .3, depositK = .3, evaporate = .01, gravity = 4, life = 30, r = 2 } = {}) {
  const br = []; let S = 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d < r) { br.push([x, y, 1 - d / r]); S += 1 - d / r; } }
  for (let n = 0; n < drops; n++) { let x = 1 + rand() * (w - 3), y = 1 + rand() * (w - 3), dx = 0, dy = 0, sp = 1, wa = 1, se = 0;
    for (let l = 0; l < life; l++) { const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i, a = H[k], b = H[k + 1], c = H[k + w], d = H[k + w + 1], gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u, h = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
      dx = dx * inertia - gx * (1 - inertia); dy = dy * inertia - gy * (1 - inertia); const L = Math.hypot(dx, dy); if (L < 1e-9) break; dx /= L; dy /= L; x += dx; y += dy; if (x < r + 1 || y < r + 1 || x >= w - r - 2 || y >= w - r - 2) break;
      const I = x | 0, J = y | 0, U = x - I, W = y - J, q = J * w + I, h2 = H[q] * (1 - U) * (1 - W) + H[q + 1] * U * (1 - W) + H[q + w] * (1 - U) * W + H[q + w + 1] * U * W, dh = h2 - h, cap = Math.max(-dh * sp * wa * capacity, minCap);
      if (se > cap || dh > 0) { const m = dh > 0 ? Math.min(dh, se) : (se - cap) * depositK; se -= m; H[k] += m * (1 - u) * (1 - v); H[k + 1] += m * u * (1 - v); H[k + w] += m * (1 - u) * v; H[k + w + 1] += m * u * v; }
      else if (i > r && j > r && i < w - r - 1 && j < w - r - 1) { const m = Math.min((cap - se) * erodeK, -dh); for (const e of br) H[(j + e[1]) * w + i + e[0]] -= m * e[2] / S; se += m; }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * gravity)); wa *= 1 - evaporate; } } return H; }
