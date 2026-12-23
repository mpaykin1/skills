// СУТКИ: восход 60 с → день 45 с → закат 60 с → ночь 60 с. Возвращает цвета неба и света для draw({ sky }).
const hex = h => [16, 8, 0].map(s => (parseInt(h.slice(1), 16) >> s & 255) / 255);
export const PARTS = { sunrise: [0, 60], day: [60, 105], sunset: [105, 165], night: [165, 225] };
export const DAY_LENGTH = 225;
// время, дымка, верх неба, свет, оттенок, сила света, звёзды, высота солнца, высота луны
const KEYS = [
  [0, '#4c4a80', '#10163a', '#ff7a5c', '#8f8fd8', 0.62, 0.75, -0.16, -0.05],
  [14, '#c07a90', '#2c3874', '#ff8a5c', '#d8a8c0', 0.75, 0.25, -0.03, -0.3],
  [30, '#ffb48c', '#5a78b8', '#ffa060', '#ffd0b0', 0.95, 0, 0.07, -0.3],
  [60, null, null, '#ffe0b0', '#fff0dc', 1.1, 0, 0.3, -0.3],
  [82, null, null, '#fff0d0', '#ffffff', 1.15, 0, 0.8, -0.3],
  [105, null, null, '#ffdc9c', '#fff0d4', 1.1, 0, 0.27, -0.3],
  [118, '#ffd8a0', '#4c84c4', '#ffc070', '#ffe4bc', 1.08, 0, 0.18, -0.3],
  [135, '#ffbe6c', '#4a74b4', '#ffa848', '#ffd09c', 1, 0, 0.09, -0.3],
  [150, '#f0806c', '#34407c', '#ff7038', '#f0a090', 0.8, 0.15, -0.02, -0.25],
  [165, '#6a5490', '#121840', '#c05c70', '#9a94dc', 0.66, 0.8, -0.16, 0.02],
  [185, '#4e4c94', '#070a26', '#c0c8ff', '#d0b4ff', 0.86, 1, -0.4, 0.27],
  [212, '#4a4a90', '#070a26', '#c0c8ff', '#d0b4ff', 0.86, 1, -0.4, 0.3],
  [225, '#4c4a80', '#10163a', '#ff7a5c', '#8f8fd8', 0.62, 0.75, -0.16, -0.05],
];
export class Sutki {
  constructor(scene) { this.base = { haze: scene.haze, top: scene.top, light: scene.light }; this.under = scene.under; this.clock = 0; this.azimuth = 0.2; this.moonAzimuth = 0.2; }
  go(part, yaw) { this.clock = PARTS[part][0] + (part === 'day' || part === 'night' ? 18 : 0); this.azimuth = yaw + 0.16; this.moonAzimuth = yaw + 0.05; }
  update(dt, yaw) {
    this.clock = (this.clock + dt) % DAY_LENGTH; const c = this.clock;
    // Пока светило не видно, оно переезжает туда, куда летит камера: восход, закат и луна всегда впереди.
    if (c > 64 && c < 100) this.azimuth += (yaw + 0.16 - this.azimuth) * Math.min(1, dt * 0.2);
    if (c > 172 && c < 224) this.azimuth = yaw + 0.16;
    if (c < 160 && c > 20) this.moonAzimuth = yaw + 0.05;
    const i = KEYS.findIndex(k => k[0] > c), a = KEYS[i - 1], b = KEYS[i], q = (c - a[0]) / (b[0] - a[0]), k = q * q * (3 - 2 * q);
    const mix = (x, y) => (Array.isArray(x) ? x.map((v, n) => v + (y[n] - v) * k) : x + (y - x) * k);
    const color = (n, day) => mix(a[n] ? hex(a[n]) : day, b[n] ? hex(b[n]) : day);
    const at = (azimuth, high) => [Math.cos(azimuth) * Math.cos(high), Math.sin(high), Math.sin(azimuth) * Math.cos(high)];
    const sunAt = at(this.azimuth, a[7] + (b[7] - a[7]) * q), moon = at(this.moonAzimuth, a[8] + (b[8] - a[8]) * q), night = Math.max(0, Math.min(1, (mix(a[6], b[6]) - 0.3) / 0.5));
    if (this.under) { // под водой нет солнца и луны: ночью темнеет, и сияющие рыбы горят ярче всего
      const low = c < 60 ? c / 60 : c < 105 ? 1 : c < 165 ? 1 - (c - 105) / 60 : 0, d = low * low * (3 - 2 * low), dim = (v, n) => v.map((x, j) => x * (n[j] + (1 - n[j]) * d));
      return { haze: dim(this.base.haze, [0.2, 0.2, 0.36]), top: dim(this.base.top, [0.12, 0.16, 0.34]), light: this.base.light * (0.34 + 0.66 * d), night: 1 - d };
    }
    this.mood = c < 60 ? 1 - Math.max(0, (c - 45) / 15) : c < 105 ? 0 : Math.min(1, (c - 105) / 6); // 0 — дневной вид без изменений
    return { haze: color(1, this.base.haze), top: color(2, this.base.top), sunColor: color(3), tint: color(4), light: mix(a[5], b[5]), stars: mix(a[6], b[6]),
      sunAt, moon, sun: night > 0.6 ? [moon[0], Math.max(0.12, moon[1]), moon[2]] : [sunAt[0], Math.max(0.06, sunAt[1]), sunAt[2]],
      disc: sunAt[1] > -0.3 ? 1 - night * 0.7 : 0, moonOn: c > 150 || c < 14 ? 1 : 0, night };
  }
}
