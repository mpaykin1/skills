/* CHALK GAMES v1.2 — «Дорисуй всё»: каждая вещь из каждой игры владельца мелом и в движении.
   Работает поверх chalk-lib.js (берёт его перья, формы и 141 готовый рисунок как детали).
   Рисунок вещи = рецепт (форма-основа) + приметы (шляпа, рога, крылья, свечение…) + движение объекта.
   Сцена = несколько рецептов в одной коробке 20×20: даль (небо, горы), середина (дома, деревья), земля.
   Данные игр — компактные строки (см. ChalkGames.data), всё рисуется на лету, без картинок.
   API: ChalkGames.draw(cs, game, index, {x,y,scale,start,tag,group}) → время конца;
        ChalkGames.games — [{key, title, n}], ChalkGames.item(game, i) → {ru, r}. */
(function (root) {
  'use strict';
  var K = root.ChalkLib && root.ChalkLib.kit; if (!K) return;
  var A = K.A, O = K.O, arc = K.arc, poly = K.poly, wave = K.wave, star = K.star, gearS = K.gearS, fig = K.fig, PI = Math.PI;
  function f2(n) { return (+n).toFixed(2); }
  function pts(a) { var r = []; for (var i = 0; i < a.length; i += 2) r.push(f2(a[i]) + ',' + f2(a[i + 1])); return r.join(' '); }
  function rect(x0, y0, x1, y1) { return pts([x0, y0, x1, y0, x1, y1, x0, y1, x0, y0]); }
  function rr(x0, y0, x1, y1, r) { return f2(x0 + r) + ',' + y0 + ' ' + f2(x1 - r) + ',' + y0 + ' ' + arc(x1 - r, y0 + r, r, r, -90, 0) + ' ' + x1 + ',' + f2(y1 - r) + ' ' + arc(x1 - r, y1 - r, r, r, 0, 90) + ' ' + f2(x0 + r) + ',' + y1 + ' ' + arc(x0 + r, y1 - r, r, r, 90, 180) + ' ' + x0 + ',' + f2(y0 + r) + ' ' + arc(x0 + r, y0 + r, r, r, 180, 270); }
  function box(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function wheel(d, x, y, r, sp) { d.L(O(x, y, r), null, 0.9).P(pts([x - r * 0.7, y, x + r * 0.7, y]) + '|' + pts([x, y - r * 0.7, x, y + r * 0.7]), A('spin', sp || -2.2, 1, 0, 1, x, y)); }
  var R = {};

  // ============ ЛЮДИ ============
  // общий человечек с приметами: o.hat 'cap'|'top'|'hood'|'helm'|'crown'|'witch'|'hair', o.dress, o.coat, o.hold 'sword'|'gun'|'staff'|'lamp'|'bag'|'book'
  function person(d, o) {
    o = o || {}; var s = o.s || 1, w = o.walk == null ? 0 : o.walk;
    var cx = o.cx || 10, g = fig(d, { walk: w, s: s, cx: cx, arms: o.hold ? 'hold' : 'swing', armR: o.armR || (o.hold ? [cx + 2.8 * s, 1 + 8.6 * s] : null), armL: o.armL, legs: !o.dress });
    var hx = g.head[0], hy = g.head[1], X = g.X, Y = g.Y;
    if (o.dress) { d.L(pts([X(10), Y(12.4), X(7.4), Y(1.2), X(12.6), Y(1.2), X(10), Y(12.4)]), A('sway', 0.05, 2, 0, 6, X(10), Y(12)), 0.9); d.P(pts([X(9.2), Y(1.2), X(9.2), Y(0.2)]) + '|' + pts([X(10.8), Y(1.2), X(10.8), Y(0.2)])); }
    if (o.coat) d.L(pts([X(8.6), Y(13), X(8), Y(4.6), X(12), Y(4.6), X(11.4), Y(13)]), A('sway', 0.04, 1.8, 0, 6, X(10), Y(13)), 0.8);
    var h = o.hat;
    if (h === 'cap') d.L(arc(hx, hy + 0.3 * s, 1.7 * s, 1.3 * s, 180, 0) + ' ' + f2(hx + 2.8 * s) + ',' + f2(hy + 0.3 * s));
    else if (h === 'top') d.L(pts([hx - 2.2 * s, hy + 1.3 * s, hx + 2.2 * s, hy + 1.3 * s]) + '|' + rect(hx - 1.3 * s, hy + 1.3 * s, hx + 1.3 * s, hy + 3.6 * s));
    else if (h === 'hood') d.L(arc(hx, hy, 2.2 * s, 2.5 * s, 200, -20) + ' ' + f2(hx + 0.6 * s) + ',' + f2(hy + 3.4 * s), A('sway', 0.05, 1.5, 0, 3, hx, hy));
    else if (h === 'helm') { d.L(arc(hx, hy, 1.9 * s, 2.1 * s, 180, 0) + ' ' + f2(hx - 1.9 * s) + ',' + f2(hy - 0.6 * s) + ' ' + f2(hx + 1.9 * s) + ',' + f2(hy - 0.6 * s) + ' ' + f2(hx + 1.9 * s) + ',' + f2(hy), null, 0.9); d.P(pts([hx - 1.2 * s, hy, hx + 1.2 * s, hy])); }
    else if (h === 'crown') d.L(pts([hx - 1.5 * s, hy + 1.3 * s, hx - 1.5 * s, hy + 3 * s, hx - 0.7 * s, hy + 2.2 * s, hx, hy + 3.4 * s, hx + 0.7 * s, hy + 2.2 * s, hx + 1.5 * s, hy + 3 * s, hx + 1.5 * s, hy + 1.3 * s]), A('pulse', 0.06, 2.4, 0, 1, hx, hy + 2));
    else if (h === 'witch') d.L(pts([hx - 2.6 * s, hy + 1.2 * s, hx + 2.6 * s, hy + 1.2 * s]) + '|' + pts([hx - 1.4 * s, hy + 1.2 * s, hx + 0.6 * s, hy + 5 * s, hx + 1.4 * s, hy + 1.2 * s]), A('sway', 0.12, 1.6, 0, 3, hx, hy + 1));
    else if (h === 'hair') d.P(arc(hx, hy + 0.2 * s, 1.9 * s, 1.9 * s, 160, -20) + '|' + pts([hx - 1.8 * s, hy, hx - 2 * s, hy - 2.6 * s]) + '|' + pts([hx + 1.8 * s, hy, hx + 2 * s, hy - 2.6 * s]), A('sway', 0.1, 1.4, 0, 3, hx, hy + 2));
    else if (h === 'mask') d.H([[hx - 1.4 * s, hy - 0.2 * s], [hx + 1.4 * s, hy - 0.2 * s], [hx + 1.4 * s, hy + 0.7 * s], [hx - 1.4 * s, hy + 0.7 * s]], null, 0.45, 0);
    else if (h === 'bun') d.L(O(hx, hy + 2.1 * s, 0.7 * s));
    else if (h === 'horns') d.L(pts([hx - 1, hy + 1, hx - 2.2, hy + 3.2]) + '|' + pts([hx + 1, hy + 1, hx + 2.2, hy + 3.2]));
    if (o.eyes) d.P(pts([hx - 0.6 * s, hy + 0.2 * s, hx - 0.4 * s, hy + 0.2 * s]) + '|' + pts([hx + 0.4 * s, hy + 0.2 * s, hx + 0.6 * s, hy + 0.2 * s]), A('pulse', 0.5, 3, 0, 1, hx, hy), 1.6);
    var ax = g.aR[0], ay = g.aR[1], hold = o.hold, sw = A('swing', 0.12, 1.5, 0, 1, ax, ay);
    if (hold === 'sword') d.L(pts([ax, ay, ax + 0.8 * s, ay + 6 * s]) + '|' + pts([ax - 0.8 * s, ay + 1 * s, ax + 1.2 * s, ay + 0.8 * s]), sw);
    else if (hold === 'gun') d.L(pts([ax - 0.4, ay, ax + 3.6 * s, ay + 0.3]) + '|' + pts([ax, ay, ax - 0.2, ay - 1.3 * s]), A('jitter', 0.08, 1, 0));
    else if (hold === 'staff') { d.L(pts([ax, ay - 6 * s, ax, ay + 6 * s]), sw); d.L(O(ax, ay + 6.8 * s, 0.8 * s), A('pulse', 0.25, 3, 0, 1, ax, ay + 6.8 * s), 0.7); }
    else if (hold === 'lamp') { d.L(pts([ax, ay, ax, ay - 1.6]) + '|' + rect(ax - 0.8, ay - 3.4, ax + 0.8, ay - 1.6), A('swing', 0.2, 2, 0, 1, ax, ay)); d.P(O(ax, ay - 2.5, 2.2), A('pulse', 0.15, 3, 0, 1, ax, ay - 2.5)); }
    else if (hold === 'bag') d.L(rect(ax - 1, ay - 3, ax + 1.4, ay - 1) + '|' + pts([ax, ay, ax, ay - 1]), A('swing', 0.15, 2, 0, 1, ax, ay));
    else if (hold === 'book') d.L(pts([ax - 1.4, ay + 0.6, ax, ay, ax + 1.4, ay + 0.6, ax + 1.4, ay - 1, ax, ay - 1.6, ax - 1.4, ay - 1, ax - 1.4, ay + 0.6]) + '|' + pts([ax, ay, ax, ay - 1.6]));
    else if (hold === 'flower') d.P(pts([ax, ay, ax + 0.4, ay + 3]) + '|' + O(ax + 0.4, ay + 3.6, 0.6), A('swing', 0.2, 2, 0, 1, ax, ay));
    if (o.cape) d.L(pts([X(8.8), Y(13.2), X(7), Y(3), X(9.2), Y(3.6)]), A('wave', 0.35, 2.4, 0, 3, X(8.8), Y(13)), 0.8);
    if (o.wings) { d.L(pts([X(9), Y(12), X(4), Y(16), X(4.6), Y(11), X(9), Y(10.6)]), A('flap', 0.35, 5, 0, 1, X(10), Y(11.5)), 0.8); d.L(pts([X(11), Y(12), X(16), Y(16), X(15.4), Y(11), X(11), Y(10.6)]), A('flap', 0.35, 5, 0, 1, X(10), Y(11.5)), 0.8); }
    if (o.glow) d.P(O(X(10), Y(10), 7.5 * s, 9 * s), A('pulse', 0.06, 1.6, 0, 1, X(10), Y(10)));
    if (o.armor) d.H([[X(8.9), Y(8.2)], [X(11.1), Y(8.2)], [X(11.4), Y(13)], [X(8.6), Y(13)]], null, 0.6);
    if (o.tail) d.L(pts([X(10), Y(8), X(6), Y(6), X(4.6), Y(8)]), A('wave', 0.4, 3, 0, 2, X(10), Y(8)), 0.8);
    return g;
  }
  R.man = function (d, v) { person(d, { walk: 0, hat: v < 0.3 ? 'cap' : v < 0.5 ? 'top' : null, coat: v > 0.6 }); };
  R.woman = function (d, v) { person(d, { hat: v < 0.5 ? 'hair' : 'bun', dress: true }); };
  R.girl = function (d, v) { person(d, { s: 0.8, hat: v < 0.5 ? 'hair' : 'bun', dress: true, hold: v > 0.7 ? 'flower' : v > 0.45 ? 'lamp' : null }); };
  R.child = function (d, v) { person(d, { s: 0.72, walk: 3.4, hat: v < 0.5 ? 'cap' : 'hair' }); };
  R.oldman = function (d, v) { person(d, { hat: 'hood', coat: true, hold: 'staff' }); };
  R.soldier = function (d, v) { person(d, { walk: v < 0.5 ? 0 : 2.8, hat: 'helm', hold: 'gun', armor: v > 0.3 }); };
  R.police = function (d, v) { person(d, { hat: 'cap', hold: v > 0.5 ? 'gun' : null, armor: true }); d.P(star(11.2, 11.6, 0.7, 0.3, 5), A('pulse', 0.3, 3, 0, 1, 11.2, 11.6)); };
  R.mage = function (d, v) { person(d, { hat: 'witch', coat: true, hold: 'staff', glow: v > 0.5 }); };
  R.ninja = function (d, v) { person(d, { walk: 3.6, hat: 'mask', hold: 'sword' }); };
  R.warrior = function (d, v) { person(d, { walk: v > 0.5 ? 2.8 : 0, hat: 'helm', hold: 'sword', armor: true, cape: v > 0.3 }); };
  R.royal = function (d, v) { person(d, { hat: 'crown', cape: true, dress: v > 0.6 }); };
  R.scientist = function (d, v) { person(d, { hat: v > 0.5 ? 'hair' : null, coat: true, hold: 'book' }); };
  R.worker = function (d, v) { person(d, { walk: 2.4, hat: 'helm', hold: 'bag' }); };
  R.diver = function (d, v) { person(d, { walk: 1.2, hat: null }); d.L(O(10, 15.5, 2.3), A('bob', 0.15, 1.2), 1).P(O(10, 15.5, 1.2) + '|' + pts([12.3, 15.5, 13.4, 13]), A('bob', 0.15, 1.2)); d.P(O(13.8, 17, 0.4) + '|' + O(14.3, 18.6, 0.3), A('particle', 0.3, 1, 0, 4, 0, 0)); };
  R.astronaut = function (d, v) { R.diver(d, v); d.L(rect(6.4, 8.6, 8.2, 12.6), null, 0.8); };
  R.pirate = function (d, v) { person(d, { hat: 'top', hold: 'sword', coat: true }); d.P(pts([9, 15.8, 10.4, 15.8])); };
  R.sailor = function (d, v) { person(d, { hat: 'cap', walk: 1.4 }); d.L(pts([7, 1, 7, 6]) + '|' + arc(7, 6, 1, 0.6, 180, 0), null, 0.7); };
  R.hunter = function (d, v) { person(d, { hat: 'hood', hold: 'gun', coat: true }); };
  R.medic = function (d, v) { person(d, { hat: 'cap', coat: true, hold: 'bag' }); d.P(pts([9.4, 11, 10.6, 11]) + '|' + pts([10, 10.4, 10, 11.6]), A('pulse', 0.3, 2, 0, 1, 10, 11)); };
  R.runner = function (d, v) { person(d, { walk: 6, hat: v > 0.5 ? 'cap' : null }); d.P(pts([4, 6, 6.5, 6]) + '|' + pts([3, 9, 5.8, 9]), A('drift', -2, 1, 0, 6, 2, 0)); };
  R.voice = function (d, v) { for (var i = 0; i < 3; i++) d.L(arc(6, 10, 2 + i * 2.2, 3 + i * 2.6, -45, 45), A('pulse', 0.12, 2.4, i, 1, 6, 10), 0.8 - i * 0.15); d.L(O(5, 10, 1.4), A('pulse', 0.2, 2.4, 0, 1, 5, 10)); };
  R.silhouette = function (d, v) { person(d, { hat: v > 0.5 ? 'hood' : null, coat: true, glow: true }); d.H(box(8.6, 4.6, 11.4, 13), null, 0.5, 70); };
  R.sleeper = function (d, v) { d.L(pts([3, 2, 17, 2]) + '|' + rect(3, 2, 17, 4.6), null, 0.9); d.L(O(5.6, 6, 1.4), A('pulse', 0.04, 0.9, 0, 1, 5.6, 6)); d.L(pts([7, 5, 15, 5.6]), A('pulse', 0.04, 0.9, 0, 1, 11, 5)); d.P('8,10 9.6,10 8,8.4 9.6,8.4|11,13 12.4,13 11,11.6 12.4,11.6', A('particle', 0.2, 0.7, 0, 6, 0, 0)); };
  R.crowd = function (d, v) { for (var i = 0; i < 3; i++) person(d, { cx: 4 + i * 6, s: 0.62 + (i % 2) * 0.1, walk: 1.6 + i * 0.7, hat: ['cap', 'hair', null][i] }); };

  // ============ СУЩЕСТВА ============
  function quad(d, o) { // четвероногий: o.neck, o.tail, o.horns, o.ears, o.long, o.s
    var s = o.s || 1, L0 = 5 - (o.long || 0), L1 = 14 + (o.long || 0), by = 6 * s + 1, bh = 3 * s, wf = o.walk || 3;
    d.L(arc((L0 + L1) / 2, by + bh / 2, (L1 - L0) / 2, bh / 2, 0, 360), A('walk', 0.12, wf), 1);
    [[L0 + 1, 0], [L0 + 2.4, PI], [L1 - 2.4, 0], [L1 - 1, PI]].forEach(function (l) { d.L(pts([l[0], by, l[0], 1]), A('swing', 0.3, wf, l[1], 1, l[0], by), 1); });
    var hx = L1 + 1.4, hy = by + bh + (o.neck || 1.6);
    d.L(pts([L1 - 0.6, by + bh * 0.8, hx, hy]), A('walk', 0.12, wf));
    d.L(arc(hx + 0.6, hy, 1.5 * s, 1.1 * s, 0, 360), A('walk', 0.12, wf));
    if (o.ears) d.P(pts([hx, hy + 0.9, hx - 0.4, hy + 2.2, hx + 0.6, hy + 1.1]), A('walk', 0.12, wf));
    if (o.horns) d.L(pts([hx + 0.2, hy + 1, hx - 0.8, hy + 3.4, hx - 2, hy + 4]) + '|' + pts([hx + 0.8, hy + 1, hx + 1.4, hy + 3.4, hx + 2.6, hy + 4]), A('walk', 0.12, wf), 0.8);
    if (o.tail !== false) d.L(pts([L0, by + bh * 0.8, L0 - 2, by + bh * 0.4 + (o.tail || 0)]), A('sway', 0.4, 3, 0, 2, L0, by + bh * 0.8), 0.9);
    if (o.spots) d.H(box(L0 + 2, by + 0.6, L1 - 2, by + bh - 0.6), A('walk', 0.12, wf), 0.9, 30);
  }
  R.wolf = function (d, v) { quad(d, { ears: true, walk: 3.8, tail: 1 }); };
  R.fox = function (d, v) { quad(d, { ears: true, walk: 3.2, tail: 2.2, s: 0.85 }); };
  R.bear = function (d, v) { quad(d, { s: 1.35, walk: 2, ears: true, tail: false, neck: 0.4 }); };
  R.cow = function (d, v) { quad(d, { s: 1.2, walk: 1.4, horns: v > 0.4, spots: true }); };
  R.goat = function (d, v) { quad(d, { s: 0.9, horns: true, walk: 2.2 }); };
  R.camel = function (d, v) { quad(d, { s: 1.1, neck: 3, walk: 1.6 }); d.L(arc(8, 10.4, 1.6, 1.6, 0, 180) + '|' + arc(11.4, 10.4, 1.6, 1.6, 0, 180), A('walk', 0.12, 1.6)); };
  R.rabbit = function (d, v) { d.L(O(9, 5, 3.6, 2.8), A('walk', 0.4, 4)).L(O(12.6, 8, 1.6), A('walk', 0.4, 4)).L(pts([12, 9.4, 11.4, 13]) + '|' + pts([13, 9.4, 13.6, 13]), A('walk', 0.4, 4)); d.P(pts([6, 2.4, 9, 2.4]) + '|' + O(5.4, 5.6, 0.6), A('walk', 0.4, 4)); };
  R.mouse = function (d, v) { d.L(arc(9, 4, 3.4, 2.2, 0, 180) + ' 5.6,4 12.4,4', A('walk', 0.12, 6)).L(O(12, 6, 0.9), A('walk', 0.12, 6)).P(wave(1, 5.6, 4, 0.5, 1), A('wave', 0.4, 6, 0, 2, 5.6, 4)); };
  R.boar = function (d, v) { quad(d, { s: 1, tail: false, walk: 3, neck: 0 }); d.P(pts([17, 8, 18, 9]), null); };
  R.snake = function (d, v) { d.L(wave(2, 15, 3, 1.4, 1.6), A('wave', 0.9, 4, 0, 3, 15, 3), 1.1); d.L(O(16.4, 3.6, 1.3, 0.9), A('bob', 0.3, 4)); d.P(pts([17.6, 3.6, 18.8, 3.4, 18.4, 4]), A('jitter', 0.3, 3)); };
  R.lizard = function (d, v) { d.L(arc(10, 4, 4, 1.2, 0, 360), A('wave', 0.4, 4, 0, 4, 10, 4)).L(pts([6, 4, 1.6, 3.6]) + '|' + O(15.2, 4.3, 1, 0.7), A('wave', 0.4, 4, 0, 4, 10, 4)); d.P(pts([7.6, 3, 6.6, 1.4]) + '|' + pts([12.4, 3, 13.4, 1.4]) + '|' + pts([8, 5, 7, 6.4]) + '|' + pts([12, 5, 13, 6.4]), A('swing', 0.3, 4, 0, 1, 10, 4)); };
  R.turtle = function (d, v) { d.L(arc(10, 2.6, 5, 4, 0, 180) + ' 5,2.6 15,2.6', A('walk', 0.06, 1)).H([[6.4, 3], [13.6, 3], [11.4, 6], [8.6, 6]], null, 1, 45).L(O(16.4, 3.6, 1.2), A('swing', 0.12, 1, 0, 1, 15, 3)); };
  R.owl = function (d, v) { d.L(arc(10, 8, 3.6, 5, 0, 360), A('pulse', 0.02, 1)); d.L(O(8.6, 10.4, 1.1) + '|' + O(11.4, 10.4, 1.1), A('pulse', 0.15, 0.6)); d.P(pts([8, 12.6, 7.4, 14.2]) + '|' + pts([12, 12.6, 12.6, 14.2]) + '|' + pts([9.6, 9.2, 10, 8.4, 10.4, 9.2])); d.L(pts([4, 3, 16, 3]), null, 0.8); };
  R.crow = function (d, v) { d.L(arc(10, 7, 3.6, 2, 0, 360), A('bob', 0.4, 1.2)).L(pts([13.4, 7.6, 16, 7.2, 13.6, 6.8]), A('bob', 0.4, 1.2)); d.L(pts([9, 8.4, 5, 13, 11, 9]), A('flap', 0.5, 6, 0, 1, 10, 8)); d.P(pts([6.4, 7, 3.4, 6]), A('bob', 0.4, 1.2)); };
  R.gull = function (d, v) { d.L(arc(6.5, 10, 3.5, 2, 180, 20) + '|' + arc(13.5, 10, 3.5, 2, 160, 0), A('flap', 0.35, 3.5, 0, 1, 10, 10.6)); d.L(arc(10, 10.6, 1.2, 0.6, 0, 360), A('bob', 0.5, 0.8)); };
  R.bee = function (d, v) { d.L(arc(10, 9, 3, 2, 0, 360), A('orbit', 0.8, 2)).H(box(8.4, 7.4, 11.6, 10.6), A('orbit', 0.8, 2), 1, 90); d.P(arc(9, 12, 1.4, 1.8, 0, 360) + '|' + arc(11, 12, 1.4, 1.8, 0, 360), A('flap', 0.6, 14, 0, 1, 10, 10.6)); };
  R.firefly = function (d, v) { for (var i = 0; i < 6; i++) d.L(O(3 + (i * 37 % 14), 4 + (i * 53 % 12), 0.35), A('orbit', 1 + (i % 3) * 0.5, 0.7 + i * 0.13, i), 1.4); };
  R.squid = function (d, v) { d.L(pts([10, 18, 13, 13, 13, 9, 7, 9, 7, 13, 10, 18]), A('bob', 0.6, 1.2)); for (var i = 0; i < 5; i++) d.L(wave(7.6 + i * 1.2, 7.6 + i * 1.2 + 0.2, 6, 0.6, 1).split(' ').slice(0, 2).join(' ') + ' ' + f2(7.4 + i * 1.3) + ',2', A('wave', 0.5, 3, i, 3, 8 + i, 9), 0.7); d.P(O(8.8, 11.4, 0.4) + '|' + O(11.2, 11.4, 0.4)); };
  R.octopus = function (d, v) { d.L(arc(10, 12, 4, 4, -20, 200), A('bob', 0.4, 1)); for (var i = 0; i < 6; i++) { var x = 6.4 + i * 1.45; d.L(pts([x, 10.6, x - 0.6 + (i % 2) * 1.2, 6, x, 2]), A('sway', 0.4, 2.2, i * 0.7, 6, x, 10.6), 0.75); } d.P(O(8.6, 12.4, 0.5) + '|' + O(11.4, 12.4, 0.5)); };
  R.shark = function (d, v) { d.L(pts([2, 9, 6, 11, 14, 11, 18, 9, 14, 7, 6, 7.4, 2, 9]), A('wave', 0.5, 2.4, 0, 6, 16, 9)).L(pts([9, 11, 10.6, 14, 12, 11]) + '|' + pts([2, 9, 0.6, 12]) + '|' + pts([2, 9, 0.6, 6.4]), A('wave', 0.5, 2.4, 0, 6, 16, 9)); d.P(pts([14.6, 8.4, 16.6, 8.2]) + '|' + O(15.6, 9.8, 0.3)); };
  R.eel = function (d, v) { d.L(wave(2, 17, 9, 1.4, 1.5), A('wave', 1, 3, 0, 3, 17, 9), 1.1).L(O(17.6, 9.2, 0.9, 0.6), A('bob', 0.3, 2)); d.P(O(18, 9.4, 0.25), A('pulse', 0.5, 4, 0, 1, 18, 9.4), 1.6); };
  R.angler = function (d, v) { d.L(arc(10, 9, 6, 4.6, 0, 360), A('bob', 0.4, 0.9)); d.L(pts([15.4, 10, 12, 9, 15.4, 7.6]), A('bob', 0.4, 0.9)); d.P(pts([13, 10.4, 13.6, 9.4, 14.2, 10.4, 14.8, 9.4]), A('bob', 0.4, 0.9)); d.L(pts([11, 13.4, 13, 17, 16, 16.6]), A('swing', 0.2, 1.6, 0, 1, 11, 13.4)); d.L(O(16.4, 16, 0.8), A('pulse', 0.4, 3, 0, 1, 16.4, 16), 1.2); d.P(pts([4, 9, 1.4, 12, 1.4, 6, 4, 9]), A('sway', 0.3, 3, 0, 2, 4, 9)); };
  R.seahorse = function (d, v) { d.L(pts([11, 16, 12.6, 15, 11, 13]) + ' ' + arc(10, 10, 2.2, 3.4, 60, -60) + ' ' + arc(9.4, 4, 1.4, 1.6, 90, -180), A('bob', 0.6, 1.4), 1); d.L(O(11.4, 15.6, 1), A('bob', 0.6, 1.4)); d.P(pts([8, 12, 6.6, 12.6, 7.8, 10.6]), A('flap', 0.4, 8, 0, 1, 8, 11.6)); };
  R.starfish = function (d, v) { d.L(star(10, 6, 5.4, 2.2, 5, 90), A('spin', 0.15, 1, 0, 1, 10, 6)); d.P(O(10, 6, 0.6)); };
  R.shell = function (d, v) { var p = []; for (var i = 0; i <= 60; i++) { var a = i / 60 * PI * 4.2, r = 0.25 * Math.exp(a * 0.19) * 2; p.push(10 + Math.cos(a) * r, 8 + Math.sin(a) * r); } d.L(pts(p), A('spin', 0.08, 1, 0, 1, 10, 8)); d.L(pts([4, 2, 16, 2]), null, 0.7); };
  R.clam = function (d, v) { d.L(arc(10, 4, 5, 2.4, 180, 360) + ' 15,4 5,4', null, 1); d.L(arc(10, 4, 5, 3, 180, 0), A('swing', 0.25, 1, 0, 1, 5, 4)); d.L(O(10, 5, 1), A('pulse', 0.25, 2, 0, 1, 10, 5), 0.9); };
  R.crabby = function (d, v) { d.L(arc(10, 6, 4, 2.4, 0, 360), A('walk', 0.2, 6)); for (var i = 0; i < 3; i++) { d.P(pts([7 - i * 0.6, 5, 5 - i, 2]), A('swing', 0.3, 6, i, 1, 7, 5)); d.P(pts([13 + i * 0.6, 5, 15 + i, 2]), A('swing', 0.3, 6, i + 1, 1, 13, 5)); } d.L(pts([6.6, 7.6, 4.4, 10, 3.4, 9]) + '|' + pts([13.4, 7.6, 15.6, 10, 16.6, 9]), A('swing', 0.2, 3, 0, 1, 10, 7.6)); };
  R.manta = function (d, v) { d.L(pts([10, 13, 18, 10, 12.6, 8.4, 10, 5, 7.4, 8.4, 2, 10, 10, 13]), A('flap', 0.3, 2, 0, 1, 10, 9)); d.L(wave(10, 10.2, 5, 0, 1).split(' ')[0] + ' 10,0.6', A('wave', 0.5, 2, 0, 3, 10, 5), 0.6); };
  R.nautilus = function (d, v) { R.shell(d, v); for (var i = 0; i < 4; i++) d.P(pts([4.6, 6 + i * 0.6, 2.4, 5 + i]), A('sway', 0.3, 2, i, 2, 4.6, 6)); };
  R.coralfish = function (d, v) { d.L(arc(10, 10, 4, 2.6, 0, 360) + '|' + pts([6, 10, 3.4, 12, 3.4, 8, 6, 10]), A('wave', 0.4, 4, 0, 4, 14, 10)); d.P(O(12.4, 10.6, 0.35) + '|' + pts([9, 8, 9, 12]) + '|' + pts([10.6, 7.6, 10.6, 12.4]), A('wave', 0.4, 4, 0, 4, 14, 10)); d.P(O(10, 10, 6.2, 4.2), A('pulse', 0.1, 2, 0, 1, 10, 10)); };
  R.slime = function (d, v) { d.L(arc(10, 1.2, 5.4, 6 + v * 2, 0, 180) + ' 4.6,1.2 15.4,1.2', A('pulse', 0.1, 2.6, 0, 1, 10, 1)); d.P(O(8.4, 4.8, 0.5) + '|' + O(11.6, 4.8, 0.5) + '|' + arc(10, 3.4, 1.2, 0.6, 200, 340), A('pulse', 0.1, 2.6, 0, 1, 10, 1)); };
  R.blob = R.slime;
  R.goblin = function (d, v) { person(d, { s: 0.8, walk: 3.2, hold: v > 0.5 ? 'sword' : 'bag' }); d.L(pts([8.3, 13, 6.4, 14.4, 8.6, 13.8]) + '|' + pts([11.7, 13, 13.6, 14.4, 11.4, 13.8]), A('walk', 0.25, 3.2)); };
  R.imp = function (d, v) { person(d, { s: 0.75, walk: 4, hat: 'horns', tail: true, wings: v > 0.5 }); };
  R.demon = function (d, v) { person(d, { s: 1.1, hat: 'horns', wings: true, tail: true, glow: v > 0.5 }); };
  R.zombie = function (d, v) { person(d, { walk: 1.2, armL: [14.4, 12.6], armR: [14.8, 13.4] }); d.P(pts([9.2, 15.6, 9.6, 15.2]) + '|' + pts([10.4, 15.2, 10.8, 15.6]), A('jitter', 0.1, 1)); };
  R.wraith = function (d, v) { d.L(arc(10, 13, 3, 3.4, -20, 200) + ' 7,13 6,3 7.6,4.4 9,2.4 10.4,4.4 12,2.4 13.4,4 14,13', A('wave', 0.5, 2, 0, 4, 10, 13), 1); d.P(O(8.8, 13.6, 0.45) + '|' + O(11.2, 13.6, 0.45), A('pulse', 0.4, 2.4, 0, 1, 10, 13.6), 1.5); d.P(O(10, 10, 7.4, 8.6), A('pulse', 0.08, 1, 0, 1, 10, 10)); };
  R.golem = function (d, v) { d.L(rect(6.4, 6, 13.6, 13), A('walk', 0.15, 1.4), 1.1).L(rect(8.4, 13, 11.6, 16), A('walk', 0.15, 1.4)).L(rect(7, 1, 9.4, 6) + '|' + rect(10.6, 1, 13, 6), A('walk', 0.15, 1.4)); d.L(rect(3.6, 6.4, 6.4, 12.6) + '|' + rect(13.6, 6.4, 16.4, 12.6), A('swing', 0.08, 1.4, 0, 1, 10, 12)); d.P(O(9.2, 14.6, 0.4) + '|' + O(10.8, 14.6, 0.4), A('pulse', 0.4, 2, 0, 1, 10, 14.6), 1.6); d.P(pts([8, 9, 10, 10.4, 12, 8.6]), A('pulse', 0.06, 2, 0, 1, 10, 9)); };
  R.colossus = function (d, v) { R.golem(d, v); d.P(O(10, 10, 9, 9.4), A('pulse', 0.04, 0.6, 0, 1, 10, 10)); };
  R.alien = function (d, v) { person(d, { s: 0.85, walk: 1.4 }); d.L(arc(10, 14.4, 2.4, 2.8, 0, 360), A('bob', 0.15, 1.2)); d.L(arc(9, 14.4, 0.7, 0.4, 0, 360) + '|' + arc(11, 14.4, 0.7, 0.4, 0, 360), A('pulse', 0.3, 2, 0, 1, 10, 14.4), 1.4); d.P(pts([9, 17, 8, 18.6]) + '|' + pts([11, 17, 12, 18.6]), A('sway', 0.3, 3, 0, 1, 10, 17)); };
  R.eyeball = function (d, v) { d.L(O(10, 10, 5.4), A('bob', 0.4, 0.9)); d.L(O(10, 10, 2.2), A('orbit', 0.8, 0.7)); d.H(box(9.2, 9.2, 10.8, 10.8), A('orbit', 0.8, 0.7), 0.5); for (var i = 0; i < 6; i++) { var a = i * PI / 3; d.P(pts([10 + Math.cos(a) * 5.4, 10 + Math.sin(a) * 5.4, 10 + Math.cos(a) * 7.4, 10 + Math.sin(a) * 7.4]), A('sway', 0.3, 2, i, 2, 10, 10)); } };
  R.scorpion = function (d, v) { d.L(arc(9, 3, 4, 1.6, 0, 360), A('walk', 0.15, 4)); d.L(pts([5, 3.4, 3, 6, 3.4, 9.4, 6, 10.4, 6.4, 9]), A('sway', 0.15, 2, 0, 4, 5, 3.4)); for (var i = 0; i < 3; i++) d.P(pts([7.6 + i * 1.6, 2, 7 + i * 1.6, 0.6]), A('swing', 0.3, 4, i, 1, 7.6 + i * 1.6, 2)); d.L(pts([13, 3.4, 15.6, 5, 17, 4]) + '|' + pts([15.6, 5, 17, 6]), A('swing', 0.15, 3, 0, 1, 13, 3.4)); };
  R.crawler = function (d, v) { d.L(arc(10, 4, 5, 2.4, 0, 360), A('walk', 0.2, 5)); for (var i = 0; i < 4; i++) { d.P(pts([7 + i * 2, 2.4, 6 + i * 2, 0.6]), A('swing', 0.4, 6, i, 1, 7 + i * 2, 2.4)); d.P(pts([7 + i * 2, 5.6, 6 + i * 2, 7.6]), A('swing', 0.4, 6, i + 1, 1, 7 + i * 2, 5.6)); } d.P(O(14, 4.6, 0.4), A('pulse', 0.5, 4, 0, 1, 14, 4.6), 1.5); };
  R.worm = function (d, v) { d.L(arc(10, 4, 6, 3, 0, 180), A('wave', 0.6, 3, 0, 4, 16, 4), 1.3); d.L(arc(4, 4, 1.4, 1.4, 0, 360), A('bob', 0.3, 3)); d.P(pts([2.8, 4.4, 3.6, 3.4, 4.4, 4.4, 5.2, 3.4])); };
  R.hound = function (d, v) { quad(d, { ears: true, walk: 4.4, tail: 0.6, long: 1 }); d.P(pts([17, 8.6, 18.6, 8.2]), A('jitter', 0.2, 1)); };
  R.giantbeast = function (d, v) { quad(d, { s: 1.6, walk: 1.2, horns: true, tail: 0.4 }); };
  R.wendigo = function (d, v) { person(d, { s: 1.15, walk: 1, hat: 'horns', eyes: true }); d.L(pts([8, 17.6, 6, 19.4, 4.6, 18.4]) + '|' + pts([12, 17.6, 14, 19.4, 15.4, 18.4]), A('sway', 0.06, 1, 0, 4, 10, 17)); };
  R.bloater = function (d, v) { d.L(O(10, 9, 6, 5.4), A('pulse', 0.06, 1.4, 0, 1, 10, 9)); d.L(pts([8, 3.6, 7.4, 1]) + '|' + pts([12, 3.6, 12.6, 1]), A('walk', 0.2, 1.4)); d.P(O(10, 13, 1.1) + '|' + O(7, 9, 0.6) + '|' + O(13.4, 7.6, 0.8), A('pulse', 0.2, 2, 0, 1, 10, 10)); };
  R.cocoon = function (d, v) { d.L(pts([10, 19, 10, 15]), A('swing', 0.1, 0.8, 0, 1, 10, 19)); d.L(arc(10, 10, 2.6, 5, 0, 360), A('swing', 0.1, 0.8, 0, 1, 10, 19)); d.H(box(7.8, 6, 12.2, 14), A('swing', 0.1, 0.8, 0, 1, 10, 19), 1, 20); };
  R.herd = function (d, v) { quad(d, { s: 0.6, walk: 2.6 }); };
  R.tentaclebeast = function (d, v) { for (var i = 0; i < 4; i++) d.L(pts([5 + i * 3, 1, 4.4 + i * 3, 6, 6 + i * 3, 11, 5 + i * 3, 14]), A('sway', 0.35, 1.4, i, 8, 5 + i * 3, 1), 1 - i * 0.08); d.L(wave(1, 19, 1, 0.3, 3), null, 0.7); };

  // ============ ТРАНСПОРТ ============
  R.truck = function (d, v) { d.L(rect(1.5, 3.4, 12.4, 10), A('bob', 0.08, 7)); d.L(pts([12.4, 3.4, 18.4, 3.4, 18.4, 7, 16.6, 9.6, 12.4, 9.6]), A('bob', 0.08, 7)); d.P(pts([13.4, 6.4, 16.8, 6.4, 15.8, 8.6, 13.4, 8.6, 13.4, 6.4]), A('bob', 0.08, 7)); wheel(d, 4.4, 3, 1.8); wheel(d, 9.4, 3, 1.8); wheel(d, 15.6, 3, 1.8); d.P(pts([0.6, 4, -1, 4.6]), A('particle', 0.4, 2, 0, -3, 0, 0)); };
  R.bus = function (d, v) { d.L(rr(1.4, 3, 18.6, 11, 1.2), A('bob', 0.08, 5)); for (var i = 0; i < 5; i++) d.P(rect(2.6 + i * 3, 7, 4.8 + i * 3, 9.6), A('bob', 0.08, 5)); wheel(d, 5, 3, 1.7); wheel(d, 15, 3, 1.7); };
  R.van = function (d, v) { d.L(pts([2, 3, 18, 3, 18, 8, 15, 11, 2, 11, 2, 3]), A('bob', 0.08, 6)); d.P(pts([15.2, 7.6, 17.4, 7.6, 15.4, 10, 13.6, 10, 13.6, 7.6, 15.2, 7.6]), A('bob', 0.08, 6)); wheel(d, 5.4, 3, 1.7); wheel(d, 14.6, 3, 1.7); };
  R.sedan = function (d, v) { d.L(pts([1.4, 3, 18.6, 3, 18.6, 5.6, 14, 6.4, 11.6, 9.4, 6.4, 9.4, 4.6, 6.4, 1.4, 5.6, 1.4, 3]), A('bob', 0.08, 7)); wheel(d, 5, 3, 1.7); wheel(d, 15, 3, 1.7); d.P(pts([18.6, 4.6, 20, 4.6]), A('pulse', 0.3, 3, 0, 1, 18.6, 4.6), 1.4); };
  R.sportscar = function (d, v) { d.L(pts([1, 2.6, 19, 2.6, 19, 4, 15, 5, 11.4, 7.2, 7, 7.2, 4.4, 5, 1, 4.6, 1, 2.6]) + '|' + pts([1, 4.6, 0.4, 6.2, 2.4, 6.2]), A('bob', 0.06, 9)); wheel(d, 4.6, 2.6, 1.5, -3.4); wheel(d, 15.4, 2.6, 1.5, -3.4); d.P(pts([0, 3.6, -2.6, 3.6]) + '|' + pts([0, 5, -2, 5]), A('drift', -3, 1, 0, 4, -2, 0)); };
  R.policecar = function (d, v) { R.sedan(d, v); d.L(rect(8.4, 9.4, 10.4, 10.6), A('jitter', 0.05, 2)); d.P(pts([7, 11.4, 5.6, 12.6]) + '|' + pts([11.8, 11.4, 13.2, 12.6]), A('pulse', 0.6, 9, 0, 1, 9.4, 10)); };
  R.tank = function (d, v) { d.L(rr(2, 1.4, 18, 4.6, 1.6), null, 1); for (var i = 0; i < 5; i++) d.P(O(4 + i * 3, 3, 0.9), A('spin', -2, 1, 0, 1, 4 + i * 3, 3)); d.L(pts([4, 4.6, 5.4, 7.4, 14.6, 7.4, 16, 4.6]), A('bob', 0.06, 4)); d.L(arc(10, 7.4, 3, 2, 0, 180), A('bob', 0.06, 4)); d.L(pts([12.6, 8.4, 19.4, 9.6]), A('swing', 0.06, 0.8, 0, 1, 12.6, 8.4)); };
  R.tram = function (d, v) { d.L(rr(2, 2.6, 18, 11, 1.4), A('bob', 0.05, 5)); for (var i = 0; i < 4; i++) d.P(rect(3.2 + i * 3.6, 6.6, 5.8 + i * 3.6, 9.4), A('bob', 0.05, 5)); d.L(pts([10, 11, 8, 14, 12, 16]) + '|' + pts([1, 16.2, 19, 16.2]), A('jitter', 0.05, 1)); wheel(d, 5, 2.2, 1.1); wheel(d, 15, 2.2, 1.1); d.L(pts([0, 1, 20, 1]), null, 0.7); };
  R.loco = function (d, v) { d.L(rect(2, 3, 9, 10) + '|' + pts([9, 3, 17, 3, 17, 7.6, 9, 7.6]), A('bob', 0.05, 6)); d.L(rect(13.6, 7.6, 15.4, 10.4), A('bob', 0.05, 6)); d.P(rect(3.4, 6.4, 7.6, 8.8), A('bob', 0.05, 6)); wheel(d, 4.4, 3, 1.6); wheel(d, 9.6, 3, 1.6); wheel(d, 14.4, 3, 1.6); d.L(O(15, 12.4, 1) + '|' + O(16.4, 14.6, 1.4), A('particle', 0.7, 1.4, 0, 5, 0, 0), 0.8); d.L(pts([0, 1.2, 20, 1.2]), null, 0.6); };
  R.wagon = function (d, v) { d.L(rect(3, 3, 17, 9), A('bob', 0.05, 5)); d.P(rect(4.4, 5.4, 9.4, 7.8) + '|' + rect(10.6, 5.4, 15.6, 7.8), A('bob', 0.05, 5)); wheel(d, 5.6, 2.6, 1.3); wheel(d, 14.4, 2.6, 1.3); d.L(pts([0, 1.2, 20, 1.2]), null, 0.6); };
  R.heli = function (d, v) { d.L(arc(8, 8, 5, 3.4, 0, 360) + '|' + pts([13, 8.6, 19, 9.6, 19.4, 11.4]) + '|' + pts([5, 3.6, 12, 3.6]) + '|' + pts([7, 4.6, 7, 3.6]) + '|' + pts([10, 4.6, 10, 3.6]), A('bob', 0.4, 1.3)); d.L(pts([1, 12.6, 15, 12.6]), A('pulse', 0.9, 18, 0, 1, 8, 12.6), 0.8); d.P(pts([8, 11.4, 8, 12.6]) + '|' + arc(5.6, 8.6, 2, 1.6, 90, 200), A('bob', 0.4, 1.3)); };
  R.drone = function (d, v) { d.L(rr(7, 8, 13, 10.6, 0.8) + '|' + pts([7, 9.6, 3, 10.6]) + '|' + pts([13, 9.6, 17, 10.6]), A('bob', 0.5, 1.6)); d.L(pts([1, 11.2, 5, 11.2]) + '|' + pts([15, 11.2, 19, 11.2]), A('pulse', 0.8, 20, 0, 1, 10, 11.2), 0.8); d.P(O(10, 7.4, 0.6), A('pulse', 0.5, 4, 0, 1, 10, 7.4), 1.4); };
  R.ufo = function (d, v) { d.L(arc(10, 9, 7, 2, 0, 360) + '|' + arc(10, 10.4, 3, 3, 0, 180), A('bob', 0.5, 1)); for (var i = 0; i < 5; i++) d.P(O(5.6 + i * 2.2, 9, 0.3), A('pulse', 0.6, 4, i, 1, 5.6 + i * 2.2, 9), 1.4); d.P(pts([7, 7, 4, 1]) + '|' + pts([13, 7, 16, 1]), A('pulse', 0.1, 2, 0, 1, 10, 7)); };
  R.boat = function (d, v) { d.L(pts([2, 6, 18, 6, 15, 2.6, 4.4, 2.6, 2, 6]), A('bob', 0.4, 1.2)); d.P(wave(0, 20, 2.4, 0.4, 3), A('wave', 0.3, 1.5, 0, 2, 10, 2)); d.L(pts([12, 6, 12, 8]) + '|' + pts([9, 3.2, 3, 1]), A('swing', 0.3, 1.6, 0, 1, 9, 3.2), 0.6); };
  R.sailboat = function (d, v) { d.L(pts([3, 5, 17, 5, 14.6, 2.4, 5.4, 2.4, 3, 5]), A('bob', 0.45, 1.1)); d.L(pts([10, 5, 10, 17]), A('bob', 0.45, 1.1)); d.L(pts([10.4, 16.6, 16, 6]) + ' 10.4,6', A('wave', 0.3, 2, 0, 6, 10, 6)); d.L(pts([9.6, 14, 5, 6.4, 9.6, 6.4]), A('wave', 0.25, 2, 1, 6, 10, 6), 0.8); d.P(wave(0, 20, 2.2, 0.4, 3), A('wave', 0.3, 1.4, 0, 2, 10, 2)); };
  R.ferry = function (d, v) { d.L(pts([1, 6, 19, 6, 17, 2.4, 3, 2.4, 1, 6]) + '|' + rect(5, 6, 15, 9.6) + '|' + rect(7, 9.6, 11, 12), A('bob', 0.3, 0.9)); for (var i = 0; i < 4; i++) d.P(O(6.6 + i * 2.4, 7.8, 0.5), A('bob', 0.3, 0.9)); d.L(rect(12, 9.6, 13.6, 13), A('bob', 0.3, 0.9)); d.P(O(13, 15, 1) + '|' + O(14, 17, 1.4), A('particle', 0.6, 1, 0, 4, 0, 0)); d.P(wave(0, 20, 2.2, 0.4, 3), A('wave', 0.3, 1.4, 0, 2, 10, 2)); };
  R.scooter = function (d, v) { d.L(pts([4, 3, 15, 3, 16, 9, 17.6, 9]) + '|' + pts([4, 3, 6, 6, 10, 6]), A('bob', 0.1, 6)); wheel(d, 4, 2.2, 1.4); wheel(d, 15, 2.2, 1.4); };
  R.bicycle = function (d, v) { wheel(d, 5, 4, 3, -2); wheel(d, 15, 4, 3, -2); d.L(pts([5, 4, 9, 4, 13, 9, 7, 9, 5, 4]) + '|' + pts([9, 4, 7, 9.6]) + '|' + pts([13, 9, 15, 4]) + '|' + pts([12.6, 10.6, 14, 10.6]), A('bob', 0.06, 4)); };
  R.cart = function (d, v) { d.L(pts([3, 4, 3, 10, 15, 10, 15, 4, 3, 4]) + '|' + pts([15, 8, 19, 9]), A('bob', 0.1, 3)); wheel(d, 6, 3.4, 2.4); wheel(d, 13, 3.4, 2.4); };
  R.capsule = function (d, v) { d.L(arc(10, 10, 3.6, 6, 0, 360), A('bob', 0.6, 0.8)); d.P(O(10, 12, 1.3) + '|' + pts([6.4, 8, 13.6, 8]), A('bob', 0.6, 0.8)); d.P(pts([9, 4, 9.4, 1.4]) + '|' + pts([11, 4, 10.6, 1.4]), A('flame', 0.5, 4, 0, 2, 10, 2)); };
  R.mech = function (d, v) { d.L(rect(6, 8, 14, 13.4), A('walk', 0.2, 1.6)); d.L(rect(8, 13.4, 12, 15.6), A('walk', 0.2, 1.6)); d.P(rect(8.6, 14, 11.4, 15), A('pulse', 0.4, 3, 0, 1, 10, 14.5), 1.3); d.L(pts([7.6, 8, 6, 4.4, 7.6, 1]) , A('swing', 0.25, 1.6, 0, 1, 7.6, 8)); d.L(pts([12.4, 8, 14, 4.4, 12.4, 1]), A('swing', 0.25, 1.6, PI, 1, 12.4, 8)); d.L(rect(3, 9, 6, 11) + '|' + pts([3, 10, 0.6, 10]), A('swing', 0.08, 1.6, 0, 1, 6, 10)); d.L(rect(14, 9, 17, 11) + '|' + pts([17, 10, 19.4, 10]), A('swing', 0.08, 1.6, PI, 1, 14, 10)); };
  R.gondola = function (d, v) { d.L(pts([0, 18, 20, 15]), null, 0.8); d.L(pts([10, 16.4, 10, 13]) + '|' + rr(6, 5, 14, 13, 1.4), A('swing', 0.08, 1.2, 0, 1, 10, 16.4)); d.P(rect(7.2, 8.4, 12.8, 11.6), A('swing', 0.08, 1.2, 0, 1, 10, 16.4)); };
  R.sled = function (d, v) { d.L(pts([2, 3, 16, 3, 18, 5]) + '|' + rect(4, 3, 14, 6) + '|' + pts([6, 3, 6, 2]) + '|' + pts([12, 3, 12, 2]), A('bob', 0.15, 3)); d.P(pts([1, 2, -1, 2]), A('drift', -2, 1, 0, 4, 0, 0)); };
  R.jet = function (d, v) { d.L(pts([1, 10, 15, 10, 19, 11, 15, 12, 1, 12, 1, 10]) + '|' + pts([8, 11, 4, 4, 7, 4, 11, 11]) + '|' + pts([3, 12, 1, 15, 2.6, 15, 5, 12]), A('bob', 0.3, 1.2)); d.P(pts([0, 11, -2.6, 11]), A('flame', 0.4, 6, 0, 1, 0, 11)); };
  R.cablecar = R.gondola;

  // ============ ПОСТРОЙКИ ============
  R.hut = function (d, v) { d.L(rect(4, 1, 16, 8) + '|' + pts([3, 8, 10, 14, 17, 8]), null, 1); d.L(rect(8.6, 1, 11.4, 5.4) + '|' + rect(12.6, 4.4, 14.6, 6.4), null, 0.8); d.L(rect(13, 10.4, 14.6, 13.4), null, 0.8); d.P(O(14, 15, 0.8) + '|' + O(15, 17, 1.1), A('particle', 0.6, 0.9, 0, 4, 0, 0)); d.H(box(12.7, 4.5, 14.5, 6.3), A('pulse', 0.1, 1.5, 0, 1, 13.6, 5.4), 0.4, 0); };
  R.cabin = R.hut;
  R.church = function (d, v) { d.L(rect(4, 1, 13, 9) + '|' + pts([3, 9, 8.5, 13, 14, 9]) + '|' + rect(13, 1, 17, 13) + '|' + pts([13, 13, 15, 18, 17, 13]), null, 1); d.L(pts([15, 18, 15, 19.6]) + '|' + pts([14.3, 19, 15.7, 19]), A('pulse', 0.06, 1, 0, 1, 15, 19)); d.L(arc(8.5, 1, 1.4, 3, 0, 180) + '|' + arc(15, 9, 0.8, 1.2, 0, 180), null, 0.8); d.L(arc(15, 11.4, 0.8, 0.7, 0, 360), A('swing', 0.3, 1.4, 0, 1, 15, 12)); };
  R.cathedral = function (d, v) { d.L(rect(5, 1, 15, 11) + '|' + pts([5, 11, 10, 15.4, 15, 11]) + '|' + rect(2, 1, 5, 14) + '|' + pts([2, 14, 3.5, 19, 5, 14]) + '|' + rect(15, 1, 18, 14) + '|' + pts([15, 14, 16.5, 19, 18, 14]), null, 1); d.L(O(10, 9, 1.8), A('spin', 0.1, 1, 0, 1, 10, 9), 0.8); d.P(star(10, 9, 1.8, 0.5, 6), A('spin', 0.1, 1, 0, 1, 10, 9)); d.L(arc(10, 1, 1.6, 3.6, 0, 180) + '|' + arc(3.5, 8, 0.6, 1.6, 0, 180) + '|' + arc(16.5, 8, 0.6, 1.6, 0, 180), null, 0.7); };
  R.skyscraper = function (d, v) { d.L(rect(6, 1, 14, 18) + '|' + pts([10, 18, 10, 20]), null, 1); for (var y = 3; y < 17; y += 2.2) d.P(pts([7.4, y, 12.6, y]), A('pulse', 0.02, 1, y, 1, 10, y)); d.P(O(10, 20, 0.4), A('pulse', 0.6, 3, 0, 1, 10, 20), 1.5); };
  R.factory = function (d, v) { d.L(pts([1, 1, 1, 8, 5, 11, 5, 8, 9, 11, 9, 8, 13, 11, 13, 1, 1, 1]) + '|' + rect(14, 1, 16.4, 16), null, 1); d.L(O(15.2, 17.6, 1.2) + '|' + O(16.6, 19.4, 1.6), A('particle', 0.9, 0.9, 0, 5, 0, 0), 0.8); for (var i = 0; i < 3; i++) d.P(rect(2.4 + i * 3.6, 3, 4.4 + i * 3.6, 5.4), A('pulse', 0.1, 1.4, i, 1, 3.4 + i * 3.6, 4)); };
  R.shop = function (d, v) { d.L(rect(3, 1, 17, 11) + '|' + pts([2, 11, 18, 11]), null, 1); d.L(pts([2, 11, 3, 13, 17, 13, 18, 11]) + '|' + wave(2, 18, 11, 0.5, 4), A('wave', 0.15, 2, 0, 4, 10, 12), 0.8); d.L(rect(4.4, 1, 7.4, 7) + '|' + rect(9, 3.6, 16, 9), null, 0.8); d.P(pts([9.4, 4, 15.6, 8.6]), A('pulse', 0.1, 1.2, 0, 1, 12, 6)); };
  R.kiosk = R.shop;
  R.gate = function (d, v) { d.L(rect(2, 1, 4.4, 14) + '|' + rect(15.6, 1, 18, 14) + '|' + pts([1, 14, 19, 14]) + '|' + pts([1.4, 16, 18.6, 16]), null, 1); d.P(pts([4.4, 12, 15.6, 12]), null); for (var i = 0; i < 5; i++) d.P(pts([6 + i * 2, 1, 6 + i * 2, 11.6]), A('swing', 0.04, 0.8, i, 1, 6 + i * 2, 11.6)); };
  R.arch = function (d, v) { d.L(pts([3, 1, 3, 10]) + ' ' + arc(10, 10, 7, 7, 180, 0) + ' 17,1|' + pts([6, 1, 6, 10]) + ' ' + arc(10, 10, 4, 4, 180, 0) + ' 14,1', null, 1); d.P(O(10, 16.4, 0.5), A('pulse', 0.4, 1.2, 0, 1, 10, 16.4)); };
  R.column = function (d, v) { d.L(rect(7.4, 2, 12.6, 3.4) + '|' + rect(8.2, 3.4, 11.8, 15.6) + '|' + rect(7, 15.6, 13, 17.2), null, 1); for (var i = 0; i < 3; i++) d.P(pts([9 + i, 3.8, 9 + i, 15.2])); if (v > 0.5) d.L(pts([8.2, 12, 10, 13.4, 11.8, 11.6]), null, 0.6); };
  R.columnbroken = function (d, v) { d.L(rect(7.4, 1, 12.6, 2.4) + '|' + pts([8.2, 2.4, 8.2, 10, 9.4, 11, 10.4, 9.6, 11.8, 10.8, 11.8, 2.4]), null, 1); d.L(rect(13, 1, 18, 3) , A('jitter', 0.05, 0.3), 0.8); d.P(O(4, 1.6, 0.6) + '|' + O(5.6, 1.4, 0.4)); };
  R.statue = function (d, v) { d.L(rect(6, 1, 14, 4), null, 1); person(d, { s: 0.8, hat: v > 0.5 ? 'crown' : null, hold: v > 0.3 ? 'staff' : null, wings: v > 0.7 }); };
  R.angel = function (d, v) { d.L(rect(6, 1, 14, 3), null, 1); person(d, { s: 0.85, wings: true, dress: true, hat: 'hair' }); d.L(O(10, 18.4, 1.4, 0.5), A('pulse', 0.15, 1.4, 0, 1, 10, 18.4), 0.7); };
  R.gargoyle = function (d, v) { d.L(rect(4, 1, 16, 4), null, 1); d.L(pts([7, 4, 7, 9, 13, 9, 13, 4]), null, 1); d.L(O(10, 11, 2.2) + '|' + pts([8.6, 12.6, 7.6, 14.6]) + '|' + pts([11.4, 12.6, 12.4, 14.6]), null, 1); d.L(pts([7, 8, 2, 12, 3, 8, 7, 6]) + '|' + pts([13, 8, 18, 12, 17, 8, 13, 6]), A('flap', 0.06, 0.8, 0, 1, 10, 8), 0.8); d.P(O(9.2, 11.4, 0.3) + '|' + O(10.8, 11.4, 0.3), A('pulse', 0.6, 1.2, 0, 1, 10, 11.4), 1.5); };
  R.obelisk = function (d, v) { d.L(pts([7.4, 1, 8.6, 16, 10, 18.6, 11.4, 16, 12.6, 1, 7.4, 1]), null, 1); d.P(pts([9.4, 6, 10.6, 6]) + '|' + pts([9.4, 9, 10.6, 9]) + '|' + O(10, 12.4, 0.6), A('pulse', 0.3, 1.6, 0, 1, 10, 9), 1.2); };
  R.pyramid = function (d, v) { d.L(pts([1, 1, 10, 13, 19, 1, 1, 1]) + '|' + pts([10, 13, 12.6, 1]), null, 1); d.H([[10, 13], [19, 1], [12.6, 1]], null, 1.2, 70); d.P(O(10, 15, 0.6), A('pulse', 0.5, 1.4, 0, 1, 10, 15)); };
  R.windmill = function (d, v) { d.L(pts([7, 1, 8.4, 12, 11.6, 12, 13, 1, 7, 1]) + '|' + arc(10, 12, 1.6, 1.6, 0, 180), null, 1); d.L(rect(9, 1, 11, 4), null, 0.7); for (var i = 0; i < 4; i++) { var a = i * PI / 2, c = Math.cos(a), s = Math.sin(a); d.L(pts([10, 13, 10 + c * 6.6, 13 + s * 6.6]) + '|' + pts([10 + c * 2 - s, 13 + s * 2 + c, 10 + c * 6.6 - s, 13 + s * 6.6 + c]), A('spin', 0.5, 1, 0, 1, 10, 13), 0.8); } };
  R.watermill = R.windmill;
  R.pier = function (d, v) { d.L(pts([1, 6, 15, 6]) + '|' + pts([1, 7, 15, 7]), null, 1); for (var i = 0; i < 5; i++) d.L(pts([2 + i * 3, 6, 2 + i * 3, 0.4]), null, 0.8); d.P(wave(0, 20, 2.4, 0.4, 3) + '|' + wave(0, 20, 1, 0.3, 4), A('wave', 0.3, 1.4, 0, 2, 10, 2)); d.L(pts([15, 7, 15, 10]) + '|' + O(15, 10.6, 0.6), A('pulse', 0.1, 1, 0, 1, 15, 10.6)); };
  R.dock = R.pier;
  R.fountain = function (d, v) { d.L(arc(10, 3, 7, 1.6, 0, 360) + '|' + pts([3, 3, 3, 1, 17, 1, 17, 3]) + '|' + pts([9.4, 3, 9.4, 8, 10.6, 8, 10.6, 3]) + '|' + arc(10, 8, 3, 0.8, 0, 360), null, 0.9); d.P(arc(7.4, 8, 2.6, 4, 20, 160) + '|' + arc(12.6, 8, 2.6, 4, 20, 160), A('pulse', 0.06, 3, 0, 1, 10, 8)); d.P(O(10, 12, 0.3) + '|' + O(8, 10, 0.3) + '|' + O(12, 10, 0.3), A('particle', -0.4, 1.6, 0, -6, 0, 0), 1.4); };
  R.grave = function (d, v) { d.L(pts([7, 1, 7, 8]) + ' ' + arc(10, 8, 3, 3, 180, 0) + ' 13,1|' + pts([3, 1, 17, 1]), null, 1); d.P(pts([10, 4, 10, 9]) + '|' + pts([8.6, 7.6, 11.4, 7.6])); d.P(pts([4, 1, 4.6, 2.6]) + '|' + pts([15, 1, 15.4, 2.4]), A('sway', 0.3, 1.4, 0, 2, 4, 1)); };
  R.cross = function (d, v) { d.L(pts([10, 1, 10, 15]) + '|' + pts([6.4, 11, 13.6, 11]), null, 1.1); d.P(O(10, 11, 4.6), A('pulse', 0.1, 1, 0, 1, 10, 11)); };
  R.altar = function (d, v) { d.L(rect(4, 1, 16, 6) + '|' + pts([3, 6, 17, 6]), null, 1); d.L(pts([7, 6, 7, 8]) + '|' + pts([13, 6, 13, 8]), null, 0.7); d.L(pts([7, 8, 6.6, 10, 7, 11.4, 7.4, 10, 7, 8]) + '|' + pts([13, 8, 12.6, 10, 13, 11.4, 13.4, 10, 13, 8]), A('flame', 0.3, 5, 0, 1, 10, 8), 0.7); d.L(O(10, 10, 1.6), A('pulse', 0.2, 1.6, 0, 1, 10, 10)); };
  R.shrine = function (d, v) { d.L(pts([2, 14, 18, 14]) + '|' + pts([3, 12, 17, 12]) + '|' + pts([5, 14, 5, 1]) + '|' + pts([15, 14, 15, 1]), null, 1); d.L(rect(8.6, 1, 11.4, 5) + '|' + pts([8, 5, 10, 7, 12, 5]), null, 0.8); d.P(O(10, 3, 0.5), A('pulse', 0.4, 2, 0, 1, 10, 3), 1.4); };
  R.totem = function (d, v) { d.L(rect(8, 1, 12, 17), null, 1); for (var i = 0; i < 3; i++) { d.P(O(9, 4 + i * 5, 0.5) + '|' + O(11, 4 + i * 5, 0.5) + '|' + pts([9, 2.6 + i * 5, 11, 2.6 + i * 5])); d.P(pts([8, 5.6 + i * 5, 12, 5.6 + i * 5])); } d.L(pts([8, 15, 4, 16.4, 8, 16.4]) + '|' + pts([12, 15, 16, 16.4, 12, 16.4]), A('flap', 0.05, 1, 0, 1, 10, 15.6)); };
  R.bunker = function (d, v) { d.L(arc(10, 1, 8, 6, 0, 180) + ' 2,1 18,1', null, 1.1); d.L(rect(6, 3.4, 14, 4.6), null, 0.8); d.H(box(6.2, 3.5, 13.8, 4.5), A('pulse', 0.1, 1, 0, 1, 10, 4), 0.4, 0); };
  R.hangar = function (d, v) { d.L(arc(10, 1, 9, 9, 0, 180) + ' 1,1 19,1', null, 1); d.L(rect(5, 1, 15, 7), null, 0.8); for (var i = 0; i < 4; i++) d.P(pts([5 + i * 3.3, 1, 5 + i * 3.3, 7])); };
  R.station = function (d, v) { d.L(rect(1, 1, 19, 9) + '|' + pts([0, 9, 10, 13, 20, 9]), null, 1); d.L(O(10, 11, 1.3), null, 0.7); d.P(pts([10, 11, 10, 11.9]) + '|' + pts([10, 11, 10.7, 11]), A('spin', 0.3, 1, 0, 1, 10, 11)); for (var i = 0; i < 4; i++) d.L(arc(3.4 + i * 4.4, 1, 1.4, 4, 0, 180), null, 0.7); };
  R.tunnel = function (d, v) { d.L(pts([1, 1, 1, 10]) + ' ' + arc(10, 10, 9, 8, 180, 0) + ' 19,1', null, 1); d.L(pts([4, 1, 4, 8]) + ' ' + arc(10, 8, 6, 5, 180, 0) + ' 16,1', null, 0.8); d.H([[4.2, 1], [15.8, 1], [15.8, 7.8], [4.2, 7.8]], null, 1.2, 0); d.L(O(10, 6, 1), A('pulse', 0.6, 1.6, 0, 1, 10, 6), 0.8); };
  R.wall = function (d, v) { d.L(rect(1, 1, 19, 12), null, 1); for (var r = 0; r < 4; r++) { d.P(pts([1, 1 + r * 2.75, 19, 1 + r * 2.75])); for (var c = 0; c < 4; c++) { var x = 3 + c * 4.6 + (r % 2) * 2.3; d.P(pts([x, 1 + r * 2.75, x, 3.75 + r * 2.75])); } } if (v > 0.5) d.P(pts([12, 12, 13, 9, 12.4, 6, 14, 3]), A('jitter', 0.05, 0.4)); };
  R.window = function (d, v) { d.L(rect(5, 4, 15, 16) + '|' + pts([10, 4, 10, 16]) + '|' + pts([5, 10, 15, 10]) + '|' + pts([4, 4, 16, 4]), null, 1); d.H(box(5.4, 10.4, 9.6, 15.6), A('pulse', 0.06, 1, 0, 1, 7.5, 13), 0.7, 45); d.P(pts([4, 16, 6, 18]) + '|' + pts([16, 16, 14, 18]), A('wave', 0.4, 1.4, 0, 3, 10, 17)); };
  R.lancet = function (d, v) { d.L(pts([7, 2, 7, 12]) + ' ' + arc(10, 12, 3, 5, 180, 0) + ' 13,2 7,2', null, 1); d.P(pts([10, 2, 10, 16]) + '|' + O(10, 13, 1.4), null); d.H(box(7.4, 2.4, 12.6, 11.6), A('pulse', 0.06, 1.2, 0, 1, 10, 7), 0.8, 30); };
  R.door = function (d, v) { d.L(rect(6, 1, 14, 15) + '|' + arc(10, 15, 4, 2, 180, 0), null, 1); d.L(pts([7, 2, 7, 14.4, 13, 14.4, 13, 2]), A('swing', 0.1, 0.8, 0, 1, 7, 8), 0.7); d.P(O(12, 8, 0.4)); };
  R.stairsR = function (d, v) { var p = [2, 1]; for (var i = 0; i < 6; i++) p.push(2 + i * 2.6, 1 + (i + 1) * 2.2, 2 + (i + 1) * 2.6, 1 + (i + 1) * 2.2); p.push(17.6, 1, 2, 1); d.L(pts(p), null, 1); };
  R.dome = function (d, v) { d.L(arc(10, 4, 8, 8, 0, 180) + ' 2,4 18,4|' + rect(1, 1, 19, 4), null, 1); d.P(arc(10, 4, 4, 8, 0, 180) + '|' + pts([10, 12, 10, 4]), null); d.L(pts([10, 12, 10, 14.6]), A('pulse', 0.1, 1, 0, 1, 10, 14)); };
  R.ruin = function (d, v) { d.L(pts([2, 1, 2, 12, 4, 13, 5, 10, 5, 1]) + '|' + pts([8, 1, 8, 7, 10, 8.6, 12, 6, 12, 1]) + '|' + pts([15, 1, 15, 15, 17, 16, 18, 13, 18, 1]), null, 1); d.P(O(10, 1.6, 0.8) + '|' + O(6.6, 1.5, 0.5)); d.P(pts([15, 9, 13.4, 7.6]) + '|' + pts([2, 6, 0.6, 4]), A('sway', 0.3, 1, 0, 2, 15, 9)); };
  R.aqueduct = function (d, v) { d.L(pts([0, 14, 20, 14]) + '|' + pts([0, 16, 20, 16]), null, 1); for (var i = 0; i < 3; i++) d.L(pts([1 + i * 6.4, 1, 1 + i * 6.4, 9]) + ' ' + arc(4.2 + i * 6.4, 9, 3.2, 3.2, 180, 0) + ' ' + f2(7.4 + i * 6.4) + ',1', null, 0.9); d.P(wave(0, 20, 15, 0.3, 5), A('wave', 0.2, 2, 0, 2, 10, 15)); };
  R.viaduct = R.aqueduct;
  R.bridgeR = function (d, v) { d.L(pts([0, 8, 20, 8]) + '|' + arc(10, 1, 9, 7, 0, 180), null, 1); for (var i = 1; i < 6; i++) d.P(pts([1 + i * 3, 8, 1 + i * 3, 1 + 7 * Math.sin(Math.acos((i * 3 - 9) / 9.5))])); d.P(wave(0, 20, 1.2, 0.3, 4), A('wave', 0.3, 1.4, 0, 2, 10, 1)); };
  R.bridgebroken = function (d, v) { d.L(pts([0, 8, 8, 8, 9, 6.6]) + '|' + pts([12, 7, 13, 8, 20, 8]) + '|' + pts([3, 8, 3, 1]) + '|' + pts([16, 8, 16, 1]), null, 1); d.L(rect(9.4, 2.4, 11.4, 3.6), A('bob', 0.15, 0.6), 0.8); d.P(wave(0, 20, 1.2, 0.3, 4), A('wave', 0.3, 1.4, 0, 2, 10, 1)); };
  R.lighthouseR = function (d, v) { d.L(pts([7, 1, 8.4, 13, 11.6, 13, 13, 1, 7, 1]) + '|' + rect(8, 13, 12, 15.6) + '|' + pts([7.6, 15.6, 10, 18, 12.4, 15.6]), null, 1); d.P(pts([7.6, 5, 12.4, 5]) + '|' + pts([8, 9, 12, 9])); d.L(pts([10, 14.4, 19.6, 17]) + '|' + pts([10, 14.4, 19.6, 12]), A('swing', 0.5, 0.8, 0, 1, 10, 14.4), 0.6); };
  R.tower = function (d, v) { d.L(rect(7, 1, 13, 14) + '|' + pts([6, 14, 6, 16, 7.5, 16, 7.5, 15, 9.2, 15, 9.2, 16, 10.8, 16, 10.8, 15, 12.5, 15, 12.5, 16, 14, 16, 14, 14, 6, 14]), null, 1); d.L(arc(10, 1, 1.4, 3, 0, 180) + '|' + rect(9.2, 9, 10.8, 11.4), null, 0.7); d.L(pts([10, 16, 10, 19.4]) + '|' + pts([10, 19.4, 13, 18.6, 10, 17.8]), A('wave', 0.3, 2.4, 0, 3, 10, 18.6), 0.8); };
  R.wizardtower = function (d, v) { d.L(rect(7.4, 1, 12.6, 12) + '|' + pts([6, 12, 10, 19.4, 14, 12, 6, 12]), null, 1); d.L(rect(9.2, 6, 10.8, 8.4), null, 0.7); d.P(star(10, 19.4, 1, 0.4, 5), A('pulse', 0.4, 2, 0, 1, 10, 19.4), 1.3); };
  R.radiotower = function (d, v) { d.L(pts([6, 1, 10, 18, 14, 1]) + '|' + pts([7.6, 7, 12.4, 7]) + '|' + pts([8.6, 12, 11.4, 12]), null, 1); d.P(pts([7.6, 7, 11.4, 12]) + '|' + pts([12.4, 7, 8.6, 12]) + '|' + pts([6.4, 2.6, 12.4, 7]) + '|' + pts([13.6, 2.6, 7.6, 7])); for (var i = 1; i < 4; i++) d.P(arc(10, 18, i * 1.6, i * 1.6, 30, 150), A('pulse', 0.2, 2, i, 1, 10, 18)); d.P(O(10, 18.4, 0.4), A('pulse', 0.6, 3, 0, 1, 10, 18.4), 1.5); };
  R.antenna = R.radiotower;
  R.pylon = function (d, v) { d.L(pts([7, 1, 9, 17, 11, 17, 13, 1]) + '|' + pts([4, 14, 16, 14]) + '|' + pts([5, 11, 15, 11]), null, 1); d.P(pts([0, 13, 4, 14]) + '|' + pts([16, 14, 20, 13]) + '|' + pts([0, 10, 5, 11]) + '|' + pts([15, 11, 20, 10]), A('sway', 0.03, 1, 0, 4, 10, 12)); };
  R.lampR = function (d, v) { d.L(pts([10, 1, 10, 14]) + '|' + pts([8, 1, 12, 1]) + '|' + pts([10, 14, 12.6, 14]), null, 1); d.L(pts([11.6, 14, 13.6, 14, 13, 12.6, 12.2, 12.6, 11.6, 14]), A('swing', 0.05, 1, 0, 1, 12.6, 14), 0.9); d.P(arc(12.6, 11.6, 3, 4, 200, 340), A('pulse', 0.12, 2.4, 0, 1, 12.6, 12)); };
  R.lantern = function (d, v) { d.L(pts([10, 19, 10, 15]), A('swing', 0.15, 1.4, 0, 1, 10, 19)); d.L(pts([8, 15, 12, 15, 12.6, 9, 7.4, 9, 8, 15]) + '|' + pts([7, 9, 13, 9]) + '|' + arc(10, 15, 2, 1, 0, 180), A('swing', 0.15, 1.4, 0, 1, 10, 19)); d.L(pts([10, 10.4, 9.4, 11.8, 10, 13.4, 10.6, 11.8, 10, 10.4]), A('flame', 0.3, 5, 0, 1, 10, 10.4), 0.7); d.P(O(10, 12, 4.6), A('pulse', 0.12, 2, 0, 1, 10, 12)); };
  R.torch = function (d, v) { d.L(pts([10, 1, 10, 11]) + '|' + pts([8.6, 11, 11.4, 11]), A('sway', 0.02, 1, 0, 6, 10, 1)); d.L(pts([8.6, 11, 9, 14, 10, 17, 11, 14, 11.4, 11]), A('flame', 0.6, 5, 0, 2, 10, 11), 0.9); d.P(pts([10, 13, 10.2, 14.4]) + '|' + O(10, 18, 0.2), A('particle', 0.3, 2, 0, 5, 0, 0), 1.4); };
  R.candle = function (d, v) { d.L(rect(8.4, 1, 11.6, 9) + '|' + pts([10, 9, 10, 10]), null, 1); d.L(pts([10, 10, 9.2, 11.6, 10, 13.6, 10.8, 11.6, 10, 10]), A('flame', 0.4, 6, 0, 1, 10, 10), 0.8); d.P(O(10, 11.6, 3.6), A('pulse', 0.12, 3, 0, 1, 10, 11.6)); d.P(pts([8.4, 8, 8, 6.4]), null); };
  R.campfire = function (d, v) { d.L(pts([4, 1, 16, 4]) + '|' + pts([4, 4, 16, 1]), null, 1); R.fireS(d, v, 10, 3, 1); d.P(O(10, 14, 0.2) + '|' + O(11, 16, 0.2), A('particle', 0.5, 1.6, 0, 6, 0, 0), 1.4); };
  R.fireS = function (d, v, x, y, s) { x = x || 10; y = y || 1; s = s || 1.4; d.L(pts([x - 3 * s, y, x - 2 * s, y + 4 * s, x - 1 * s, y + 3 * s, x, y + 7 * s, x + 1 * s, y + 3 * s, x + 2 * s, y + 4.6 * s, x + 3 * s, y]), A('flame', 0.6, 4, 0, 3, x, y), 1); d.P(pts([x - 1 * s, y, x, y + 3.6 * s, x + 1 * s, y]), A('flame', 0.5, 5, 1, 2, x, y)); };
  R.sign = function (d, v) { d.L(pts([10, 1, 10, 9]) + '|' + rect(4, 9, 16, 15), A('sway', 0.02, 1, 0, 6, 10, 1)); d.P(pts([5.6, 13, 14.4, 13]) + '|' + pts([5.6, 11, 12, 11]), A('sway', 0.02, 1, 0, 6, 10, 1)); };
  R.billboard = function (d, v) { d.L(pts([6, 1, 6, 8]) + '|' + pts([14, 1, 14, 8]) + '|' + rect(2, 8, 18, 16), null, 1); d.P(star(10, 12, 2.6, 1, 5), A('pulse', 0.15, 2, 0, 1, 10, 12)); };
  R.neon = function (d, v) { d.L(rect(2, 6, 18, 14), A('jitter', 0.04, 0.6)); d.L(wave(4, 16, 10, 1.4, 2), A('pulse', 0.04, 9, 0, 1, 10, 10), 1.2); d.P(rect(1, 5, 19, 15), A('pulse', 0.06, 1.4, 0, 1, 10, 10)); };
  R.trafficlight = function (d, v) { d.L(pts([10, 1, 10, 8]) + '|' + rr(8, 8, 12, 18, 1), null, 1); d.L(O(10, 16, 0.9), A('pulse', 0.3, 1, 0, 1, 10, 16)); d.P(O(10, 13, 0.9) + '|' + O(10, 10, 0.9)); };
  R.flag = function (d, v) { d.L(pts([5, 1, 5, 18]), null, 1); d.L(pts([5, 17.6, 16, 16]) + '|' + pts([16, 16, 16, 11]) + '|' + pts([16, 11, 5, 12.6]), A('wave', 0.6, 3, 0, 3, 5, 14), 0.9); };
  R.banner = function (d, v) { d.L(pts([3, 17, 17, 17]), null, 1); d.L(pts([5, 17, 5, 6, 10, 8.4, 15, 6, 15, 17]), A('sway', 0.06, 1.6, 0, 8, 10, 17), 0.9); d.P(star(10, 12.4, 2, 0.8, 5), A('sway', 0.06, 1.6, 0, 8, 10, 17)); };
  R.fence = function (d, v) { for (var i = 0; i < 6; i++) d.L(pts([2 + i * 3.2, 1, 2 + i * 3.2, 8, 2.8 + i * 3.2, 9]), null, 0.9); d.P(pts([1, 3, 19, 3]) + '|' + pts([1, 6.4, 19, 6.4])); };
  R.ladder = function (d, v) { d.L(pts([7, 1, 7, 18]) + '|' + pts([13, 1, 13, 18]), null, 1); for (var i = 0; i < 6; i++) d.P(pts([7, 3 + i * 2.8, 13, 3 + i * 2.8])); };
  R.chimney = function (d, v) { d.L(rect(7, 1, 13, 14) + '|' + rect(6, 14, 14, 15.6), null, 1); d.L(O(10, 17.4, 1.3) + '|' + O(11, 19.4, 1.8), A('particle', 0.8, 0.8, 0, 6, 0, 0), 0.8); };
  R.balcony = function (d, v) { d.L(rect(3, 6, 17, 18) + '|' + rect(7, 6, 13, 14), null, 1); d.L(pts([2, 6, 18, 6]) + '|' + pts([2, 9, 18, 9]), null, 0.8); for (var i = 0; i < 8; i++) d.P(pts([2.4 + i * 2.2, 6, 2.4 + i * 2.2, 9])); d.P(pts([8, 14, 8.4, 12]), A('wave', 0.2, 1, 0, 2, 10, 13)); };
  R.cornice = R.balcony;
  R.dam = function (d, v) { d.L(pts([1, 1, 4, 14, 16, 14, 19, 1]) + '|' + pts([0, 14, 20, 14]), null, 1); d.P(wave(4, 16, 15.4, 0.3, 4), A('wave', 0.3, 1.4, 0, 2, 10, 15)); for (var i = 0; i < 3; i++) d.L(pts([7 + i * 3, 12, 7 + i * 3, 1]), A('wave', 0.4, 4, i, 2, 7 + i * 3, 12), 0.7); };
  R.castleR = function (d, v) { var fn = K.fn('castle'); fn && fn(d); };
  R.village = function (d, v) { R.hut(d, v); };
  R.cityblock = function (d, v) { var fn = K.fn('skyline'); fn && fn(d); };
  R.palace = function (d, v) { d.L(rect(3, 1, 17, 9) + '|' + pts([2, 9, 18, 9]), null, 1); d.L(arc(10, 9, 4, 5, 0, 180) + '|' + pts([10, 14, 10, 16]), null, 1); d.L(rect(1, 1, 3, 12) + '|' + arc(2, 12, 1, 1.6, 0, 180) + '|' + rect(17, 1, 19, 12) + '|' + arc(18, 12, 1, 1.6, 0, 180), null, 0.8); for (var i = 0; i < 4; i++) d.P(arc(5 + i * 3.4, 4, 0.9, 1.8, 0, 180) + '|' + pts([4.1 + i * 3.4, 4, 4.1 + i * 3.4, 2]) + '|' + pts([5.9 + i * 3.4, 4, 5.9 + i * 3.4, 2])); d.P(pts([10, 16, 12.4, 15.4, 10, 14.8]), A('wave', 0.3, 2, 0, 2, 10, 15.4)); };
  R.temple = function (d, v) { var fn = K.fn('temple'); fn && fn(d); };
  R.market = function (d, v) { for (var i = 0; i < 2; i++) { var x = 1 + i * 9.6; d.L(pts([x, 1, x, 9]) + '|' + pts([x + 8, 1, x + 8, 9]) + '|' + rect(x, 1, x + 8, 4), null, 0.9); d.L(pts([x - 0.6, 9, x + 4, 12, x + 8.6, 9]) + '|' + wave(x - 0.6, x + 8.6, 9, 0.4, 3), A('wave', 0.2, 1.6, i, 4, x + 4, 10), 0.8); d.P(O(x + 2, 5, 0.7) + '|' + O(x + 4, 5, 0.7) + '|' + O(x + 6, 5, 0.7)); } };
  R.room = function (d, v) { d.L(pts([1, 1, 5, 5, 15, 5, 19, 1]) + '|' + pts([5, 5, 5, 18]) + '|' + pts([15, 5, 15, 18]) + '|' + pts([1, 19, 5, 18, 15, 18, 19, 19]), null, 0.9); d.L(rect(8, 9, 12, 14), null, 0.7); d.H(box(8.3, 9.3, 11.7, 13.7), A('pulse', 0.08, 1, 0, 1, 10, 11.5), 0.8, 45); d.L(rect(6, 5, 9, 7) + '|' + pts([7.5, 18, 7.5, 16.6]) + '|' + arc(7.5, 16, 1.2, 0.6, 0, 360), A('swing', 0.1, 1.2, 0, 1, 7.5, 18), 0.7); };
  R.interior = R.room;
  R.lab = function (d, v) { d.L(rect(1, 1, 19, 6) + '|' + pts([1, 6, 19, 6]), null, 1); d.L(pts([4, 6, 4, 9.4, 3, 11.6, 6, 11.6, 5, 9.4, 5, 6]), null, 0.8); d.P(O(4.5, 10.6, 0.3) + '|' + O(4.2, 12.6, 0.2), A('particle', 0.2, 1.4, 0, 4, 0, 0), 1.2); d.L(rect(9, 6, 15, 11) + '|' + pts([12, 6, 12, 5]), null, 0.8); d.P(wave(9.6, 14.4, 8.6, 0.8, 2), A('drift', 1, 1, 0, 5, 9.6, 0)); d.L(rect(16, 6, 18, 14), null, 0.7); d.P(O(17, 12.4, 0.4) + '|' + O(17, 10.6, 0.4), A('pulse', 0.5, 3, 0, 1, 17, 11.5), 1.4); };
  R.office = function (d, v) { d.L(pts([2, 6, 18, 6]) + '|' + pts([4, 6, 4, 1]) + '|' + pts([16, 6, 16, 1]), null, 1); d.L(rect(7, 6, 13, 11) + '|' + pts([10, 6, 10, 6.6]), null, 0.8); d.P(pts([8, 9.6, 12, 9.6]) + '|' + pts([8, 8.2, 11, 8.2]), A('pulse', 0.05, 2, 0, 1, 10, 9)); d.L(rect(14, 6, 16.4, 9), null, 0.6); };
  R.garden = function (d, v) { d.L(pts([0, 1, 20, 1]), null, 0.8); for (var i = 0; i < 5; i++) { var x = 2.4 + i * 3.8; d.P(pts([x, 1, x, 5 + (i % 2) * 2]), A('sway', 0.2, 1.4, i, 4, x, 1)); d.L(O(x, 5.8 + (i % 2) * 2, 1), A('sway', 0.2, 1.4, i, 4, x, 1), 0.7); } d.L(pts([2, 1, 2, 10, 18, 10, 18, 1]), null, 0.5); };
  R.camp = function (d, v) { d.L(pts([1, 1, 6, 9, 11, 1]) + '|' + pts([6, 9, 6, 10.4]), A('sway', 0.02, 1, 0, 8, 6, 1)); d.P(pts([6, 1, 6, 6]), null); R.fireS(d, v, 15, 1, 0.8); };
  R.tent = function (d, v) { var fn = K.fn('tent'); fn && fn(d); };

  // ============ ПРЕДМЕТЫ ============
  R.barrel = function (d, v) { d.L(arc(10, 1.6, 4.4, 1, 180, 360) + '|' + pts([5.6, 1.6, 5, 7, 5.6, 12.4]) + '|' + pts([14.4, 1.6, 15, 7, 14.4, 12.4]) + '|' + arc(10, 12.4, 4.4, 1, 0, 360), null, 1); d.P(arc(10, 4.4, 4.8, 1, 180, 360) + '|' + arc(10, 9.6, 4.8, 1, 180, 360)); if (v > 0.6) d.P(pts([8.6, 6, 10, 8.6, 11.4, 6, 8.6, 6]), A('pulse', 0.2, 2, 0, 1, 10, 7)); };
  R.crate = function (d, v) { d.L(rect(4, 1, 15, 11) + '|' + pts([4, 11, 7, 14, 18, 14, 15, 11]) + '|' + pts([18, 14, 18, 4, 15, 1]), null, 1); d.P(pts([4, 1, 15, 11]) + '|' + pts([4, 11, 15, 1])); };
  R.chest = function (d, v) { d.L(rect(4, 1, 16, 7), null, 1); d.L(pts([4, 7]) + ' ' + arc(10, 7, 6, 3, 180, 0) + '|' + pts([4, 7, 16, 7]), A('swing', 0.12, 1.2, 0, 1, 4, 7), 1); d.L(rect(9.2, 5.6, 10.8, 7.6), null, 0.7); d.P(pts([7, 10, 6.4, 12]) + '|' + pts([10, 10.6, 10, 12.8]) + '|' + pts([13, 10, 13.6, 12]), A('pulse', 0.3, 2.4, 0, 1, 10, 10), 1.3); };
  R.coin = function (d, v) { d.L(O(10, 9, 4.4), A('spin', 0, 1)); d.L(arc(10, 9, 4.4, 4.4, 0, 360), A('pulse', 0.08, 3, 0, 1, 10, 9), 0.7); d.P(pts([10, 6.4, 10, 11.6]) + '|' + pts([11.6, 10.4, 10, 11, 8.6, 10, 11.4, 8, 10, 7, 8.4, 7.6])); d.P(star(15, 13.6, 1.2, 0.3, 4), A('pulse', 0.6, 3, 0, 1, 15, 13.6), 1.3); };
  R.coins = function (d, v) { for (var i = 0; i < 4; i++) d.L(arc(10, 1.6 + i * 1.4, 4, 1, 0, 360), null, 0.8); d.L(O(15, 9, 2.6), A('bob', 0.5, 1.6)); };
  R.key = function (d, v) { d.L(O(6, 10, 2.6) + '|' + pts([8.6, 10, 17, 10, 17, 8]) + '|' + pts([14.4, 10, 14.4, 8.4]), A('swing', 0.12, 1.4, 0, 1, 6, 12.6)); d.P(star(6, 10, 1, 0.3, 4), A('pulse', 0.4, 3, 0, 1, 6, 10)); };
  R.potion = function (d, v) { d.L(pts([8.8, 14, 8.8, 11]) + ' ' + arc(10, 7, 4, 4.4, 110, 430) + ' 11.2,14|' + rect(8.4, 14, 11.6, 15.4), null, 1); d.P(wave(6.4, 13.6, 7.6, 0.3, 2), A('wave', 0.3, 2, 0, 2, 10, 7.6)); d.P(O(9, 5, 0.4) + '|' + O(11, 6, 0.3), A('particle', 0.3, 1.2, 0, 5, 0, 0), 1.3); };
  R.jar = function (d, v) { d.L(rr(6, 1, 14, 11, 1.4) + '|' + rect(7, 11, 13, 13), null, 1); d.P(O(10, 6, 1.6), A('pulse', 0.2, 1.6, 0, 1, 10, 6)); d.P(pts([6.4, 4, 13.6, 4])); };
  R.bottle = function (d, v) { d.L(pts([8, 1, 8, 9, 9.2, 11, 9.2, 15, 10.8, 15, 10.8, 11, 12, 9, 12, 1, 8, 1]), A('swing', 0.06, 1, 0, 1, 10, 1)); d.P(rect(8.4, 3, 11.6, 6.6), A('swing', 0.06, 1, 0, 1, 10, 1)); };
  R.can = function (d, v) { d.L(rect(7, 1, 13, 11) + '|' + arc(10, 11, 3, 0.8, 0, 360), null, 1); d.P(pts([7, 4, 13, 4]) + '|' + pts([7, 8, 13, 8])); d.P(O(14, 13, 0.4) + '|' + O(15, 15, 0.3), A('particle', 0.3, 1, 0, 3, 0, 0)); };
  R.book = function (d, v) { d.L(pts([2, 4, 10, 6, 18, 4, 18, 14, 10, 16, 2, 14, 2, 4]) + '|' + pts([10, 6, 10, 16]), null, 1); d.L(pts([10, 16, 15, 15, 15, 5, 10, 6]), A('swing', 0.2, 1, 0, 1, 10, 10), 0.7); d.P(pts([4, 9, 8, 10]) + '|' + pts([4, 11, 8, 12])); };
  R.scroll = function (d, v) { d.L(arc(4, 14, 1.4, 1.4, 0, 360) + '|' + pts([4, 15.4, 16, 15.4]) + '|' + pts([4, 12.6, 4, 4, 16, 4, 16, 15.4]) + '|' + arc(16, 4, 1.4, 1.4, 0, 360), A('sway', 0.03, 1, 0, 8, 10, 4)); d.P(pts([6, 12, 14, 12]) + '|' + pts([6, 9.6, 13, 9.6]) + '|' + pts([6, 7.2, 12, 7.2]), A('sway', 0.03, 1, 0, 8, 10, 4)); };
  R.letter = function (d, v) { d.L(rect(3, 4, 17, 14) + '|' + pts([3, 14, 10, 8.6, 17, 14]), A('bob', 0.3, 1)); d.P(O(10, 8.6, 0.9), A('pulse', 0.2, 2, 0, 1, 10, 8.6)); };
  R.note = R.letter;
  R.map = function (d, v) { d.L(pts([2, 4, 7, 6, 13, 4, 18, 6, 18, 16, 13, 14, 7, 16, 2, 14, 2, 4]) + '|' + pts([7, 6, 7, 16]) + '|' + pts([13, 4, 13, 14]), null, 1); d.P(pts([4, 7, 6, 10, 10, 9, 12, 12, 15, 11]), null); d.P(pts([15, 11, 16, 12]) + '|' + pts([16, 11, 15, 12]), A('pulse', 0.4, 2, 0, 1, 15.5, 11.5), 1.3); };
  R.gem = function (d, v) { d.L(pts([6, 12, 8, 15, 12, 15, 14, 12, 10, 5, 6, 12]) + '|' + pts([6, 12, 14, 12]) + '|' + pts([8, 15, 10, 12, 12, 15]), A('bob', 0.5, 1.2)); d.P(star(14.6, 15.6, 1.4, 0.3, 4), A('pulse', 0.6, 3, 0, 1, 14.6, 15.6), 1.3); d.P(O(10, 11, 6.4), A('pulse', 0.1, 1.6, 0, 1, 10, 11)); };
  R.crystalR = function (d, v) { var fn = K.fn('crystal'); fn && fn(d); };
  R.pearl = function (d, v) { d.L(O(10, 9, 3), A('pulse', 0.06, 1.4, 0, 1, 10, 9)); d.P(arc(9, 10, 1.4, 1.4, 100, 170), A('pulse', 0.06, 1.4, 0, 1, 10, 9)); d.P(O(10, 9, 5.4), A('pulse', 0.12, 1.4, 0, 1, 10, 9)); };
  R.orb = function (d, v) { d.L(O(10, 10, 4.6), A('bob', 0.5, 1)); d.P(arc(10, 10, 4.6, 1.4, 0, 360), A('spin', 0.6, 1, 0, 1, 10, 10)); d.P(O(10, 10, 7), A('pulse', 0.15, 1.6, 0, 1, 10, 10)); d.P(O(10, 10, 1.4), A('pulse', 0.4, 3, 0, 1, 10, 10), 1.3); };
  R.ring = function (d, v) { d.L(O(10, 8, 4, 3.4) + '|' + O(10, 8, 3, 2.4), A('spin', 0.06, 1, 0, 1, 10, 8)); d.L(pts([9, 11.4, 10, 13, 11, 11.4, 9, 11.4]), A('pulse', 0.3, 2.4, 0, 1, 10, 12), 0.8); };
  R.heart = function (d, v) { d.L(pts([10, 4]) + ' ' + arc(7.4, 11, 2.8, 2.8, -30, 180) + ' ' + arc(12.6, 11, 2.8, 2.8, 0, 210) + ' 10,4', A('pulse', 0.12, 4.4, 0, 1, 10, 9)); d.P(O(10, 9, 7), A('pulse', 0.1, 4.4, 0, 1, 10, 9)); };
  R.skull = function (d, v) { d.L(arc(10, 11, 4.6, 4.6, -40, 220) + ' 7,6 7,4 13,4 13,6', A('bob', 0.15, 0.8)); d.L(O(8.2, 10.6, 1.1) + '|' + O(11.8, 10.6, 1.1), A('pulse', 0.15, 1.2, 0, 1, 10, 10.6)); d.P(pts([10, 8.6, 9.4, 7.4, 10.6, 7.4, 10, 8.6]) + '|' + pts([8.6, 4, 8.6, 5.4]) + '|' + pts([10, 4, 10, 5.4]) + '|' + pts([11.4, 4, 11.4, 5.4])); };
  R.bone = function (d, v) { d.L(pts([5, 8, 15, 12]) + '|' + O(4.2, 8.6, 1) + '|' + O(5, 7, 1) + '|' + O(15, 13, 1) + '|' + O(15.8, 11.4, 1), A('spin', 0.06, 1, 0, 1, 10, 10)); };
  R.hand = function (d, v) { d.L(pts([7, 1, 7, 9, 5, 12, 6, 12.6, 8, 10.6, 8, 15, 9, 15, 9, 10.4, 9.6, 16, 10.6, 16, 10.6, 10.4, 11.2, 15.4, 12.2, 15.4, 12, 10.4, 12.6, 13.4, 13.6, 13.4, 13, 8, 12, 1]), A('swing', 0.06, 1.2, 0, 1, 10, 1)); };
  R.eye = function (d, v) { d.L(arc(10, 6, 7, 6, 40, 140) + ' ' + arc(10, 14, 7, 6, 220, 320), A('pulse', 0.03, 1, 0, 1, 10, 10)); d.L(O(10, 10, 2.2), A('orbit', 0.7, 0.6)); d.H(box(9.2, 9.2, 10.8, 10.8), A('orbit', 0.7, 0.6), 0.5); };
  R.mask = function (d, v) { d.L(arc(10, 10, 5.4, 7, 0, 360), A('bob', 0.3, 0.8)); d.L(arc(7.8, 11.4, 1.4, 0.8, 0, 360) + '|' + arc(12.2, 11.4, 1.4, 0.8, 0, 360) + '|' + arc(10, 6, 2, 1, 200, 340), A('bob', 0.3, 0.8)); };
  R.helmet = function (d, v) { d.L(arc(10, 6, 6, 7, 0, 180) + ' 4,6 4,3 16,3 16,6', null, 1); d.L(rect(6, 6, 14, 9), A('pulse', 0.05, 2, 0, 1, 10, 7.5), 0.8); d.P(pts([10, 13, 10, 15]), null); };
  R.divehelmet = function (d, v) { d.L(O(10, 10, 6) + '|' + rect(5, 2, 15, 4.4), A('bob', 0.3, 0.8)); d.L(O(10, 10.6, 2.8) + '|' + O(5, 10, 1.2) + '|' + O(15, 10, 1.2), A('bob', 0.3, 0.8), 0.8); d.P(pts([7.4, 10.6, 12.6, 10.6]) + '|' + pts([10, 8, 10, 13.2]), A('bob', 0.3, 0.8)); d.P(O(13, 17, 0.4) + '|' + O(14, 18.6, 0.3), A('particle', 0.3, 1, 0, 3, 0, 0)); };
  R.bell = function (d, v) { d.L(pts([10, 17, 10, 15]) + '|' + pts([6, 5, 7, 12]) + ' ' + arc(10, 12, 3, 3, 180, 0) + ' 14,5|' + pts([4.6, 5, 15.4, 5]), A('swing', 0.25, 1.2, 0, 1, 10, 17)); d.L(O(10, 4, 0.9), A('swing', 0.4, 1.2, 0.5, 1, 10, 17)); d.P(arc(10, 9, 8, 6, -30, 30) + '|' + arc(10, 9, 8, 6, 150, 210), A('pulse', 0.15, 2.4, 0, 1, 10, 9)); };
  R.bed = function (d, v) { d.L(pts([2, 1, 2, 9]) + '|' + pts([18, 1, 18, 6]) + '|' + rect(2, 3, 18, 5.4), null, 1); d.L(arc(5, 6.4, 1.8, 1, 0, 360), null, 0.8); d.P(arc(12, 5.4, 6, 1.4, 0, 180), A('pulse', 0.03, 0.8, 0, 1, 12, 5)); };
  R.chair = function (d, v) { d.L(pts([6, 1, 6, 14, 7, 14]) + '|' + pts([6, 7, 14, 7, 14, 1]) + '|' + pts([7, 7, 7, 13.4, 6, 13.4]), null, 1); d.P(pts([6.4, 10, 6.4, 13]), null); };
  R.table = function (d, v) { d.L(pts([2, 8, 18, 8]) + '|' + pts([4, 8, 4, 1]) + '|' + pts([16, 8, 16, 1]), null, 1); d.L(rect(7, 8, 9, 10.4) + '|' + O(13, 9.4, 1.3, 0.6), null, 0.7); d.P(O(13, 11.6, 0.3), A('particle', 0.2, 1, 0, 3, 0, 0)); };
  R.desk = R.table;
  R.bench = function (d, v) { d.L(pts([2, 6, 18, 6]) + '|' + pts([2, 7, 18, 7]) + '|' + pts([3, 6, 3, 1]) + '|' + pts([17, 6, 17, 1]) + '|' + pts([2, 10, 18, 10]) + '|' + pts([3, 7, 3, 10]) + '|' + pts([17, 7, 17, 10]), null, 1); };
  R.shelf = function (d, v) { d.L(rect(3, 1, 17, 17), null, 1); for (var i = 1; i < 4; i++) d.P(pts([3, 1 + i * 4, 17, 1 + i * 4])); for (var j = 0; j < 9; j++) d.P(rect(4 + (j % 3) * 4.4, 1.4 + Math.floor(j / 3) * 4, 5.4 + (j % 3) * 4.4, 4 + Math.floor(j / 3) * 4)); };
  R.mirror = function (d, v) { d.L(arc(10, 11, 4.4, 6.6, 0, 360), A('pulse', 0.02, 1, 0, 1, 10, 11)); d.P(pts([8, 9, 11, 14]) + '|' + pts([9, 8, 12.4, 12.6]), A('pulse', 0.2, 1.4, 0, 1, 10, 11)); d.L(pts([10, 4.4, 10, 1]) + '|' + pts([7, 1, 13, 1]), null, 0.9); };
  R.clockR = function (d, v) { var fn = K.fn('clock'); fn && fn(d); };
  R.phone = function (d, v) { var fn = K.fn('phone'); fn && fn(d); };
  R.monitor = function (d, v) { d.L(rr(3, 5, 17, 16, 1) + '|' + pts([10, 5, 10, 2.4]) + '|' + pts([6.6, 2.4, 13.4, 2.4]), null, 1); d.P(wave(4.4, 15.6, 10.6, 1.6, 2), A('drift', 2, 1, 0, 11, 4.4, 0)); d.P(rect(4, 6, 16, 15), A('pulse', 0.02, 6, 0, 1, 10, 10.5)); };
  R.crt = R.monitor;
  R.radio = function (d, v) { d.L(rr(3, 2, 17, 11, 1.4) + '|' + pts([13, 11, 16, 17]), null, 1); d.L(O(7, 6.6, 2.4), A('pulse', 0.05, 6, 0, 1, 7, 6.6), 0.8); d.P(pts([11, 8.6, 16, 8.6]) + '|' + pts([11, 6.6, 16, 6.6]) + '|' + pts([11, 4.6, 16, 4.6])); for (var i = 1; i < 3; i++) d.P(arc(16, 17, i * 1.4, i * 1.4, 0, 120), A('pulse', 0.2, 2, i, 1, 16, 17)); };
  R.sonar = function (d, v) { d.L(O(10, 10, 7), null, 1); d.P(O(10, 10, 4.6) + '|' + O(10, 10, 2.2) + '|' + pts([3, 10, 17, 10]) + '|' + pts([10, 3, 10, 17])); d.L(pts([10, 10, 16, 13.4]), A('spin', 0.8, 1, 0, 1, 10, 10), 0.9); d.P(O(13.4, 6.6, 0.4), A('pulse', 0.6, 0.8, 0, 1, 13.4, 6.6), 1.6); };
  R.radar = R.sonar;
  R.gauge = function (d, v) { d.L(arc(10, 7, 6, 6, 0, 180) + ' 4,7 16,7', null, 1); for (var i = 0; i <= 6; i++) { var a = PI * i / 6; d.P(pts([10 + Math.cos(a) * 5, 7 + Math.sin(a) * 5, 10 + Math.cos(a) * 6, 7 + Math.sin(a) * 6])); } d.L(pts([10, 7, 13, 11]), A('swing', 0.5, 1.3, 0, 1, 10, 7), 0.8); };
  R.valve = function (d, v) { d.L(pts([1, 6, 19, 6]) + '|' + pts([1, 9, 19, 9]), null, 1); d.L(pts([10, 9, 10, 12]), null, 0.8); d.L(O(10, 13.4, 3, 1) + '|' + pts([7, 13.4, 13, 13.4]), A('spin', 0.3, 1, 0, 1, 10, 13.4), 0.8); d.P(O(16, 11, 0.4) + '|' + O(17, 13, 0.6), A('particle', 0.4, 1.2, 0, 4, 0, 0)); };
  R.pipes = function (d, v) { var fn = K.fn('pipe'); fn && fn(d); };
  R.cable = function (d, v) { d.L(pts([1, 16]) + ' ' + wave(1, 19, 13, 2, 0.5), A('sway', 0.05, 1, 0, 6, 10, 13), 0.9); d.P(pts([4, 13.6, 6, 12.4]) + '|' + pts([13, 13, 11, 12]), A('jitter', 0.3, 1)); };
  R.magnet = function (d, v) { d.L(pts([5, 14, 5, 8]) + ' ' + arc(10, 8, 5, 5, 180, 360) + ' 15,14|' + pts([7.4, 14, 7.4, 8]) + ' ' + arc(10, 8, 2.6, 2.6, 180, 360) + ' 12.6,14', A('bob', 0.15, 1.6)); d.P(pts([5, 12, 7.4, 12]) + '|' + pts([12.6, 12, 15, 12])); d.P(arc(10, 16, 4, 2, 200, 340), A('pulse', 0.2, 3, 0, 1, 10, 16)); };
  R.battery = function (d, v) { d.L(rr(6, 2, 14, 15, 1) + '|' + rect(8.4, 15, 11.6, 16.4), null, 1); d.H(box(6.6, 2.6, 13.4, 9), A('pulse', 0.08, 1.4, 0, 1, 10, 6), 0.8, 0); d.P(pts([10, 13, 9, 10.6, 11, 10.6, 10, 8.4]), A('jitter', 0.1, 1)); };
  R.fuel = function (d, v) { d.L(pts([5, 1, 5, 13, 7, 15, 15, 15, 15, 1, 5, 1]) + '|' + rect(12, 15, 14, 17), null, 1); d.P(pts([7, 4, 13, 12]) + '|' + pts([7, 12, 13, 4])); d.P(O(13, 19, 0.3), A('particle', 0.2, 1, 0, 2, 0, 0)); };
  R.canister = R.fuel;
  R.ammo = function (d, v) { for (var i = 0; i < 4; i++) d.L(pts([4 + i * 3.4, 1, 4 + i * 3.4, 9]) + ' ' + arc(5 + i * 3.4, 9, 1, 2.4, 180, 0) + ' ' + f2(6 + i * 3.4) + ',1', A('bob', 0.06, 2, i), 0.8); d.L(pts([3, 1, 17.4, 1]), null, 0.8); };
  R.pickup = function (d, v) { d.L(O(10, 9, 4.4), A('bob', 0.6, 1.4)); d.P(pts([10, 6.6, 10, 11.4]) + '|' + pts([7.6, 9, 12.4, 9]), A('bob', 0.6, 1.4)); d.P(O(10, 9, 6.4), A('pulse', 0.15, 2, 0, 1, 10, 9)); d.P(arc(10, 1, 4, 0.8, 0, 360), A('pulse', 0.2, 1.4, 0, 1, 10, 1)); };
  R.gift = function (d, v) { d.L(rect(5, 1, 15, 9) + '|' + rect(4, 9, 16, 11.6) + '|' + pts([10, 1, 10, 11.6]), null, 1); d.L(arc(8, 13, 2, 1.4, 0, 360) + '|' + arc(12, 13, 2, 1.4, 0, 360), A('pulse', 0.06, 2, 0, 1, 10, 12), 0.8); };
  R.toy = function (d, v) { d.L(O(10, 11, 3.4) + '|' + O(10, 5.4, 4.4, 3.6), A('bob', 0.15, 1)); d.L(O(7.4, 14, 1.1) + '|' + O(12.6, 14, 1.1), A('bob', 0.15, 1)); d.P(O(9, 11.6, 0.3) + '|' + O(11, 11.6, 0.3) + '|' + arc(10, 10.4, 0.8, 0.5, 200, 340), A('bob', 0.15, 1)); d.L(pts([5.6, 6, 4, 8.4]) + '|' + pts([14.4, 6, 16, 8.4]), A('swing', 0.2, 1.4, 0, 1, 10, 6), 0.8); };
  R.teddy = R.toy;
  R.ball = function (d, v) { d.L(O(10, 5, 4), A('bob', 2.6, 3.2)); d.P(arc(10, 5, 4, 1.4, 0, 360) + '|' + arc(10, 5, 1.4, 4, 0, 360), A('bob', 2.6, 3.2)); d.P(arc(10, 1, 3, 0.6, 0, 360)); };
  R.umbrella = function (d, v) { d.L(arc(10, 11, 7, 5, 0, 180) + ' ' + wave(3, 17, 11, 0.6, 3.5), A('sway', 0.05, 1, 0, 6, 10, 2)); d.L(pts([10, 16, 10, 2.6]) + ' ' + arc(9, 2.6, 1, 1, 0, -180), A('sway', 0.05, 1, 0, 6, 10, 2)); };
  R.broom = function (d, v) { d.L(pts([5, 17, 12, 6]), A('swing', 0.2, 1.2, 0, 1, 5, 17)); d.L(pts([12, 6, 10, 2, 16, 2.6, 14, 7.4, 12, 6]), A('swing', 0.2, 1.2, 0, 1, 5, 17)); d.P(pts([11, 2.4, 12.4, 5.4]) + '|' + pts([13.4, 2.4, 13.6, 5.6]), A('swing', 0.2, 1.2, 0, 1, 5, 17)); };
  R.basket = function (d, v) { d.L(pts([4, 8, 6, 1, 14, 1, 16, 8, 4, 8]) + '|' + arc(10, 8, 5, 6, 0, 180), A('swing', 0.08, 1, 0, 1, 10, 14)); d.P(pts([5, 5, 15, 5]) + '|' + pts([8, 1, 7, 8]) + '|' + pts([12, 1, 13, 8]), A('swing', 0.08, 1, 0, 1, 10, 14)); d.L(O(8, 9, 1) + '|' + O(11, 9.4, 1.2), A('swing', 0.08, 1, 0, 1, 10, 14), 0.7); };
  R.bag = function (d, v) { d.L(rr(4, 1, 16, 11, 2) + '|' + arc(10, 11, 3, 3, 0, 180), A('swing', 0.06, 1, 0, 1, 10, 14)); d.P(pts([4, 7, 16, 7]) + '|' + rect(9, 5.6, 11, 8.4), A('swing', 0.06, 1, 0, 1, 10, 14)); };
  R.seed = function (d, v) { d.L(arc(10, 6, 2.6, 4, 0, 360), A('bob', 0.3, 1)); d.P(pts([10, 10, 10, 13]) + ' ' + arc(11.4, 13, 1.4, 1, 180, 0) + '|' + arc(8.6, 13, 1.4, 1, 0, 180), A('sway', 0.3, 1.4, 0, 3, 10, 10)); };
  R.herb = function (d, v) { d.L(pts([10, 1, 10, 12]), A('sway', 0.15, 1.4, 0, 6, 10, 1)); for (var i = 0; i < 4; i++) d.L(arc(10 + (i % 2 ? 2 : -2), 4 + i * 2.4, 2, 1, 0, 360), A('sway', 0.15, 1.4, i * 0.3, 6, 10, 1), 0.7); d.P(O(10, 13.4, 0.9), A('pulse', 0.2, 2, 0, 1, 10, 13.4)); };
  R.feather = function (d, v) { d.L(pts([5, 3, 15, 17]), A('drift', 0.3, 1, 0, 2, 0, 0)); d.L(arc(10, 10, 3, 8, 0, 360), A('sway', 0.1, 1, 0, 6, 5, 3), 0.7); };
  R.charm = function (d, v) { d.L(pts([10, 18, 10, 14]) + '|' + pts([7, 14, 13, 14, 10, 6, 7, 14]), A('swing', 0.25, 1.4, 0, 1, 10, 18)); d.P(O(10, 11, 1), A('pulse', 0.3, 2, 0, 1, 10, 11)); };
  R.relic = function (d, v) { d.L(pts([10, 3, 14, 9, 10, 17, 6, 9, 10, 3]), A('bob', 0.4, 0.9)); d.P(O(10, 10, 1.6) + '|' + pts([10, 3, 10, 17]), A('bob', 0.4, 0.9)); d.P(O(10, 10, 7.4), A('pulse', 0.1, 1.4, 0, 1, 10, 10)); };
  R.cocktail = R.bottle;
  R.film = function (d, v) { d.L(rect(2, 5, 18, 15), A('drift', 1.2, 1, 0, 3, 2, 0)); for (var i = 0; i < 4; i++) d.P(rect(3 + i * 4, 7, 6 + i * 4, 13) + '|' + pts([3 + i * 4, 6, 4 + i * 4, 6]) + '|' + pts([3 + i * 4, 14, 4 + i * 4, 14]), A('drift', 1.2, 1, 0, 4, 2, 0)); };
  R.tire = function (d, v) { d.L(O(10, 8, 6) + '|' + O(10, 8, 3), A('spin', 1.4, 1, 0, 1, 10, 8)); for (var i = 0; i < 8; i++) { var a = i * PI / 4; d.P(pts([10 + Math.cos(a) * 3, 8 + Math.sin(a) * 3, 10 + Math.cos(a) * 6, 8 + Math.sin(a) * 6]), A('spin', 1.4, 1, 0, 1, 10, 8)); } };
  R.log = function (d, v) { d.L(pts([3, 2, 16, 2]) + '|' + pts([3, 7, 16, 7]) + '|' + arc(3, 4.5, 1.2, 2.5, 90, 270) + '|' + O(16, 4.5, 1.2, 2.5), null, 1); d.P(O(16, 4.5, 0.5, 1)); d.P(pts([7, 7, 7.6, 9]), A('sway', 0.3, 1.4, 0, 2, 7, 7)); };
  R.plank = function (d, v) { d.L(rect(2, 3, 18, 6), null, 1); d.P(pts([3, 4.5, 17, 4.5]) + '|' + O(5, 4.5, 0.3) + '|' + O(15, 4.5, 0.3)); };
  R.rope = function (d, v) { d.L(pts([10, 19]) + ' ' + wave(10, 10.2, 12, 0, 1).split(' ')[0] + ' 10,4', A('sway', 0.2, 1.2, 0, 8, 10, 19), 0.9); d.L(O(10, 3, 1.4), A('sway', 0.2, 1.2, 0, 8, 10, 19), 0.8); };
  R.anchorR = function (d, v) { var fn = K.fn('anchor'); fn && fn(d); };
  R.shipwheel = function (d, v) { d.L(O(10, 10, 5) + '|' + O(10, 10, 1.4), A('spin', 0.3, 1, 0, 1, 10, 10)); for (var i = 0; i < 8; i++) { var a = i * PI / 4; d.L(pts([10 + Math.cos(a) * 1.4, 10 + Math.sin(a) * 1.4, 10 + Math.cos(a) * 7, 10 + Math.sin(a) * 7]), A('spin', 0.3, 1, 0, 1, 10, 10), 0.7); } };
  R.doubloon = R.coin;
  R.debris = function (d, v) { var p = [[4, 2, 1.4], [9, 1.6, 1], [14, 2.4, 1.8], [7, 6, 0.8], [12, 8, 0.7]]; p.forEach(function (q, i) { d.L(pts([q[0] - q[2], q[1] - q[2] * 0.6, q[0] + q[2], q[1] - q[2] * 0.4, q[0] + q[2] * 0.6, q[1] + q[2] * 0.7, q[0] - q[2] * 0.8, q[1] + q[2] * 0.5, q[0] - q[2], q[1] - q[2] * 0.6]), i > 2 ? A('particle', -0.4, 1, i, -6, 0, 0) : A('jitter', 0.04, 0.4, i), 0.8); }); };
  R.rubble = R.debris;
  R.junk = R.debris;
  R.casings = function (d, v) { for (var i = 0; i < 4; i++) d.L(rect(4 + i * 3.4, 2 + (i % 2), 5.4 + i * 3.4, 5 + (i % 2)), A('particle', -0.6, 1.4, i, -5, 0, 0), 0.8); };
  R.decal = function (d, v) { d.H([[4, 4], [16, 5], [15, 15], [5, 14]], A('pulse', 0.03, 1, 0, 1, 10, 10), 1.2, 30); d.P(rect(4, 4, 16, 15)); };
  R.footprints = function (d, v) { for (var i = 0; i < 5; i++) d.L(arc(3 + i * 3.4, 3 + (i % 2) * 2.4, 0.8, 1.3, 0, 360), A('pulse', 0.15, 1.4, i, 1, 3 + i * 3.4, 4), 0.7); };
  R.web = function (d, v) { for (var i = 0; i < 8; i++) { var a = i * PI / 4; d.P(pts([10, 10, 10 + Math.cos(a) * 8, 10 + Math.sin(a) * 8]), A('sway', 0.03, 1, i, 8, 10, 10)); } for (var r = 2; r < 9; r += 2.2) d.P(star(10, 10, r, r * 0.86, 4, 0), A('sway', 0.03, 1, r, 8, 10, 10)); d.L(O(12.4, 7, 0.8), A('bob', 0.6, 0.8), 1); };

  // ============ ОРУЖИЕ ============
  R.shotgun = function (d, v) { d.L(pts([2, 7, 15, 7]) + '|' + pts([2, 8.4, 15, 8.4]) + '|' + pts([15, 7, 18.6, 5.4, 18.6, 8.4, 15, 9.6]) + '|' + pts([8, 6.6, 10, 6.6, 10, 5.4]), A('swing', 0.05, 1, 0, 1, 15, 8)); d.P(pts([0.6, 7.6, -1, 7.6]), A('pulse', 0.6, 6, 0, 1, 1, 7.6), 1.4); };
  R.smg = function (d, v) { d.L(pts([3, 9, 15, 9, 15, 11, 3, 11, 3, 9]) + '|' + pts([9, 9, 9, 5, 10.6, 5, 10.6, 9]) + '|' + pts([13, 9, 13.6, 6.6]) + '|' + pts([15, 10, 18, 9]), A('jitter', 0.08, 1.6)); d.P(pts([1, 10, 3, 10]), A('pulse', 0.6, 9, 0, 1, 2, 10), 1.4); };
  R.blaster = function (d, v) { d.L(pts([4, 9, 13, 9, 15, 10.4, 13, 12, 4, 12, 4, 9]) + '|' + pts([11, 9, 12, 5.4, 13.6, 5.4, 13, 9]) + '|' + O(7, 10.5, 0.8), A('swing', 0.04, 1.6, 0, 1, 12, 9)); d.P(pts([4, 10.5, 0.6, 10.5]), A('pulse', 0.4, 4, 0, 1, 2, 10.5), 1.3); };
  R.lasergun = R.blaster;
  R.grenade = function (d, v) { d.L(arc(10, 7, 4, 4.8, 0, 360) + '|' + rect(8.6, 11.6, 11.4, 13) + '|' + pts([11.4, 12.4, 14, 11]), A('swing', 0.1, 1.4, 0, 1, 10, 7)); d.P(pts([6, 7, 14, 7]) + '|' + pts([10, 2.2, 10, 11.6]), A('swing', 0.1, 1.4, 0, 1, 10, 7)); d.P(O(14.4, 13, 0.4), A('particle', 0.3, 3, 0, 3, 0, 0), 1.4); };
  R.launcher = function (d, v) { d.L(rect(2, 9, 17, 12) + '|' + pts([8, 9, 8, 6]) + '|' + pts([12, 9, 12, 6.4]), A('swing', 0.04, 1, 0, 1, 10, 9)); d.L(pts([17, 9, 19, 10.5, 17, 12]), A('pulse', 0.2, 3, 0, 1, 18, 10.5), 0.8); };
  R.katana = function (d, v) { d.L(arc(-4, 1, 20, 18, 10, 60) + '|' + pts([4, 4, 7, 7]), A('swing', 0.12, 1.2, 0, 1, 4, 4)); d.L(pts([4.4, 2.6, 2.6, 4.4]) + '|' + pts([3.4, 3.4, 1, 1]), A('swing', 0.12, 1.2, 0, 1, 4, 4)); };
  R.dagger = function (d, v) { var fn = K.fn('knife'); fn && fn(d); };
  R.scythe = function (d, v) { d.L(pts([5, 1, 11, 18]), A('swing', 0.1, 1, 0, 1, 5, 1)); d.L(pts([11, 18]) + ' ' + arc(16, 13, 6, 5, 130, 20) + ' ' + arc(16, 15, 5, 4, 30, 120), A('swing', 0.1, 1, 0, 1, 5, 1)); };
  R.flail = function (d, v) { d.L(pts([4, 2, 8, 9]), null, 1); d.P(pts([8, 9, 11, 11, 13, 12]), A('swing', 0.5, 2, 0, 1, 8, 9)); d.L(O(14, 12.6, 2) + '|' + star(14, 12.6, 3, 2, 6), A('swing', 0.5, 2, 0, 1, 8, 9), 0.8); };
  R.mace = R.flail;
  R.boomerang = function (d, v) { d.L(pts([5, 9, 10, 14, 15, 9, 13.6, 8, 10, 11.6, 6.4, 8, 5, 9]), A('spin', 2.6, 1, 0, 1, 10, 10.6)); };
  R.sling = function (d, v) { d.L(pts([10, 1, 10, 7, 6, 13]) + '|' + pts([10, 7, 14, 13]), null, 1); d.P(pts([6, 13, 10, 10.6, 14, 13]), A('piston', 0.8, 2, 0, -PI / 2)); d.L(O(10, 10.4, 0.7), A('piston', 0.8, 2, 0, -PI / 2), 0.8); };
  R.trident = function (d, v) { d.L(pts([10, 1, 10, 15]) + '|' + pts([7, 15, 7, 13, 13, 13, 13, 15]) + '|' + pts([10, 15, 10, 19]) + '|' + pts([6.4, 14.4, 7, 15.6, 7.6, 14.4]) + '|' + pts([12.4, 14.4, 13, 15.6, 13.6, 14.4]), A('swing', 0.06, 1, 0, 1, 10, 1)); d.P(pts([9.4, 18.4, 10, 19.6, 10.6, 18.4]), A('pulse', 0.4, 3, 0, 1, 10, 19), 1.3); };
  R.harpoon = function (d, v) { d.L(pts([1, 8, 17, 8]) + '|' + pts([17, 8, 15, 9.6]) + '|' + pts([17, 8, 15, 6.4]) + '|' + pts([19, 8, 17, 8]), A('piston', 0.7, 1.4, 0, 0)); d.P(wave(1, 4, 6, 0.6, 2), A('wave', 0.4, 2, 0, 2, 1, 6)); };
  R.harpoongun = function (d, v) { d.L(rect(3, 7, 12, 9.4) + '|' + pts([6, 7, 6, 4.4]) + '|' + pts([12, 8.2, 19, 8.2]) + '|' + pts([19, 8.2, 17.4, 9.4]) + '|' + pts([19, 8.2, 17.4, 7]), A('swing', 0.04, 1, 0, 1, 6, 7)); };
  R.spearR = function (d, v) { var fn = K.fn('spear'); fn && fn(d); };
  R.whip = function (d, v) { d.L(pts([3, 3, 6, 6]), null, 1.1); d.P(pts([6, 6]) + ' ' + wave(6, 18, 9, 2, 1.4), A('wave', 1, 4, 0, 4, 6, 6)); };
  R.claw = function (d, v) { for (var i = 0; i < 3; i++) d.L(arc(6 + i * 4, 4, 3, 10, 30, 100), A('swing', 0.15, 2.4, i * 0.4, 1, 6 + i * 4, 4), 1); };
  R.fists = function (d, v) { d.L(rr(3, 5, 9, 11, 1.4) + '|' + pts([4.4, 11, 4.4, 9]) + '|' + pts([6, 11, 6, 9]) + '|' + pts([7.6, 11, 7.6, 9]), A('piston', 1.2, 4, 0, 0)); d.L(rr(11, 5, 17, 11, 1.4) + '|' + pts([12.4, 11, 12.4, 9]) + '|' + pts([14, 11, 14, 9]) + '|' + pts([15.6, 11, 15.6, 9]), A('piston', 1.2, 4, PI, 0)); };
  R.turret = function (d, v) { d.L(rect(5, 1, 15, 5) + '|' + arc(10, 5, 4, 3.4, 0, 180), null, 1); d.L(pts([12, 7, 19, 9]) + '|' + pts([12, 6, 19, 8]), A('swing', 0.2, 0.6, 0, 1, 10, 6.4), 0.9); d.P(O(10, 6.6, 0.5), A('pulse', 0.5, 3, 0, 1, 10, 6.6), 1.4); };
  R.mine = function (d, v) { d.L(O(10, 10, 4.6) + '|' + pts([10, 5.4, 10, 1]), A('bob', 0.5, 0.8)); for (var i = 0; i < 8; i++) { var a = i * PI / 4; d.L(pts([10 + Math.cos(a) * 4.6, 10 + Math.sin(a) * 4.6, 10 + Math.cos(a) * 6.4, 10 + Math.sin(a) * 6.4]), A('bob', 0.5, 0.8), 0.8); } d.P(O(10, 10, 1), A('pulse', 0.5, 2, 0, 1, 10, 10), 1.4); };
  R.torpedo = function (d, v) { d.L(pts([2, 8.6, 14, 8.6]) + ' ' + arc(14, 10, 4, 1.4, -90, 90) + ' 2,11.4 2,8.6|' + pts([2, 8.6, 0.6, 7]) + '|' + pts([2, 11.4, 0.6, 13]), A('drift', 3, 1, 0, 24, 0, 0)); d.P(O(-1, 10, 0.4) + '|' + O(-2.4, 10.6, 0.3), A('particle', 0.3, 2, 0, 3, 0, 0)); };
  R.rocketR = function (d, v) { var fn = K.fn('rocket'); fn && fn(d); };
  R.missile = R.torpedo;
  R.cannonball = function (d, v) { d.L(O(14, 12, 2.4), A('drift', 3, 1, 0, 24, 0, 0)); d.P(pts([1, 8, 10, 11]) + '|' + pts([2, 10, 10.6, 12.4]), A('drift', 3, 1, 0, 24, 0, 0)); };
  R.arrowR = function (d, v) { d.L(pts([2, 6, 16, 12]) + '|' + pts([16, 12, 14, 12.6]) + '|' + pts([16, 12, 15, 10.4]) + '|' + pts([2, 6, 2.6, 8]) + '|' + pts([2, 6, 4, 5.6]), A('drift', 3, 1, 0, 24, 0, 0)); };
  R.bulletR = function (d, v) { var fn = K.fn('bullet'); fn && fn(d); };
  R.shuriken = function (d, v) { d.L(star(10, 10, 5, 1.4, 4, 45) + '|' + O(10, 10, 0.8), A('spin', 4, 1, 0, 1, 10, 10)); };
  R.bow2 = function (d, v) { var fn = K.fn('bow'); fn && fn(d); };

  // ============ ПРИРОДА ============
  R.pine = function (d, v) { d.L(pts([10, 1, 10, 3]), null, 1); d.L(pts([4, 3, 10, 8, 16, 3, 4, 3]) + '|' + pts([5.4, 7, 10, 12, 14.6, 7]) + '|' + pts([6.8, 11, 10, 16, 13.2, 11]) + '|' + pts([10, 16, 10, 18]), A('sway', 0.08, 0.9, 0, 10, 10, 1), 1); if (v > 0.5) d.P(O(7, 5.4, 0.4) + '|' + O(12.6, 9.6, 0.4), A('sway', 0.08, 0.9, 0, 10, 10, 1), 1.3); };
  R.fir = R.pine;
  R.palm = function (d, v) { d.L(pts([10, 1, 10.6, 6, 11.4, 11, 12, 15]), A('sway', 0.05, 0.8, 0, 10, 10, 1), 1); for (var i = 0; i < 5; i++) { var a = PI * (0.1 + i * 0.2); d.L(pts([12, 15]) + ' ' + arc(12 + Math.cos(a) * 3, 15 + Math.sin(a) * 1, 3, 2.2, i < 2.5 ? 180 : 0, i < 2.5 ? 0 : 180), A('sway', 0.12, 1.2, i, 4, 12, 15), 0.8); } };
  R.birch = function (d, v) { d.L(pts([9.4, 1, 9.6, 16]) + '|' + pts([10.6, 1, 10.4, 16]), A('sway', 0.05, 0.8, 0, 12, 10, 1), 1); d.P(pts([9.4, 5, 10, 5]) + '|' + pts([10, 9, 10.6, 9]) + '|' + pts([9.4, 12, 10.2, 12])); d.L(arc(10, 15, 4.4, 4.6, 0, 360), A('sway', 0.1, 1, 0, 8, 10, 1), 0.8); d.P(O(6, 9, 0.3) + '|' + O(14, 11, 0.3), A('particle', -0.4, 0.6, 0, -8, 0, 0)); };
  R.willow = function (d, v) { d.L(pts([10, 1, 10, 13]), A('sway', 0.04, 0.6, 0, 12, 10, 1), 1.1); d.L(arc(10, 13, 6, 4, 0, 180), A('sway', 0.06, 0.6, 0, 10, 10, 1), 0.9); for (var i = 0; i < 6; i++) d.P(pts([4.6 + i * 2.2, 14.4, 4.4 + i * 2.2, 6]), A('sway', 0.15, 1, i, 8, 4.6 + i * 2.2, 14.4)); };
  R.oak = function (d, v) { d.L(pts([8.6, 1, 9, 9, 7, 12]) + '|' + pts([11.4, 1, 11, 9, 13, 12]), A('sway', 0.04, 0.6, 0, 12, 10, 1), 1.1); d.L(arc(10, 13.4, 7.4, 5, 0, 360) + '|' + arc(6.6, 15, 3, 2.4, 60, 250) + '|' + arc(13.4, 15, 3, 2.4, -70, 120), A('sway', 0.06, 0.7, 0, 12, 10, 1), 0.9); };
  R.sakura = function (d, v) { R.oak(d, v); for (var i = 0; i < 5; i++) d.P(O(4 + i * 3, 12 - (i % 2) * 3, 0.4), A('particle', -0.8, 0.6, i, -10, 0, 0), 1.3); };
  R.deadtree = function (d, v) { d.L(pts([10, 1, 10, 9, 6, 14, 5, 17]) + '|' + pts([10, 9, 13, 13, 15, 13.6]) + '|' + pts([13, 13, 13, 16]) + '|' + pts([8, 11.4, 9, 15]), A('sway', 0.04, 0.7, 0, 12, 10, 1), 1); };
  R.bush = function (d, v) { d.L(arc(6, 3, 4, 3.4, 0, 200) + ' ' + arc(10, 5, 4, 4, 20, 160) + ' ' + arc(14, 3, 4, 3.4, -20, 180) + '|' + pts([2, 1, 18, 1]), A('sway', 0.06, 1.2, 0, 6, 10, 1), 1); if (v > 0.5) d.P(O(7, 4, 0.4) + '|' + O(12, 6, 0.4) + '|' + O(15, 3, 0.4), A('sway', 0.06, 1.2, 0, 6, 10, 1), 1.3); };
  R.fern = function (d, v) { for (var j = 0; j < 3; j++) { var x = 6 + j * 4; d.P(pts([x, 1, x + (j - 1) * 3, 12]), A('sway', 0.15, 1.2, j, 8, x, 1)); for (var i = 1; i < 6; i++) { var y = 1 + i * 2, xx = x + (j - 1) * 3 * i / 6; d.P(pts([xx, y, xx - 1.6, y + 1]) + '|' + pts([xx, y, xx + 1.6, y + 1]), A('sway', 0.15, 1.2, j, 8, x, 1)); } } };
  R.flowers = function (d, v) { for (var i = 0; i < 3; i++) { var x = 5 + i * 5, h = 6 + (i % 2) * 3; d.P(pts([x, 1, x, h]), A('sway', 0.2, 1.4, i, 6, x, 1)); d.L(star(x, h + 1, 1.6, 0.7, 5), A('sway', 0.2, 1.4, i, 6, x, 1), 0.7); } };
  R.rose = function (d, v) { d.P(pts([10, 1, 10, 11]) + '|' + pts([10, 5, 12, 6.4]) + '|' + pts([10, 7, 8, 8]), A('sway', 0.1, 1.2, 0, 8, 10, 1)); var p = []; for (var i = 0; i <= 40; i++) { var a = i / 40 * PI * 5, r = 0.3 + i / 40 * 2.6; p.push(10 + Math.cos(a) * r, 13 + Math.sin(a) * r); } d.L(pts(p), A('sway', 0.1, 1.2, 0, 8, 10, 1), 0.8); };
  R.lavender = function (d, v) { for (var i = 0; i < 5; i++) { var x = 5 + i * 2.5; d.P(pts([x, 1, x + (i - 2) * 0.6, 11]), A('sway', 0.2, 1.4, i, 8, x, 1)); for (var j = 0; j < 4; j++) d.P(O(x + (i - 2) * 0.6 * (8 + j) / 10, 8 + j, 0.4), A('sway', 0.2, 1.4, i, 8, x, 1)); } };
  R.reeds = function (d, v) { var fn = K.fn('reed'); fn && fn(d); };
  R.grassR = function (d, v) { var fn = K.fn('grass'); fn && fn(d); };
  R.vineR = function (d, v) { var fn = K.fn('vine'); fn && fn(d); };
  R.moss = function (d, v) { d.L(arc(10, 1, 7, 3.4, 0, 180) + ' 3,1 17,1', A('pulse', 0.04, 1, 0, 1, 10, 1), 0.9); for (var i = 0; i < 6; i++) d.P(pts([4 + i * 2.4, 1 + Math.sin(i) * 0.4 + 1.6, 4.4 + i * 2.4, 3.6]), A('sway', 0.3, 1.6, i, 2, 4 + i * 2.4, 2)); d.P(O(8, 3, 0.3) + '|' + O(13, 2.6, 0.3), A('pulse', 0.5, 2, 0, 1, 10, 3), 1.4); };
  R.coral = function (d, v) { d.L(pts([10, 1, 10, 8, 7, 12, 6, 16]) + '|' + pts([10, 8, 13, 11, 14, 15]) + '|' + pts([7, 12, 4, 14]) + '|' + pts([13, 11, 16, 12]) + '|' + pts([10, 5, 12, 6, 12, 8]), A('sway', 0.05, 0.8, 0, 10, 10, 1), 1.1); d.P(O(6, 16.4, 0.4) + '|' + O(14, 15.4, 0.4) + '|' + O(4, 14.4, 0.4), A('pulse', 0.3, 1.6, 0, 1, 10, 14), 1.3); };
  R.braincoral = function (d, v) { d.L(arc(10, 1, 7, 6, 0, 180) + ' 3,1 17,1', null, 1); d.P(wave(4, 16, 3, 0.6, 4) + '|' + wave(5, 15, 5, 0.6, 3.6), A('pulse', 0.03, 1, 0, 1, 10, 3)); };
  R.seafan = function (d, v) { for (var i = 0; i < 6; i++) { var a = PI * (0.15 + i * 0.14); d.P(pts([10, 1, 10 + Math.cos(a) * 9, 1 + Math.sin(a) * 9]), A('sway', 0.12, 1, 0, 8, 10, 1)); } d.P(arc(10, 1, 6, 6, 20, 160) + '|' + arc(10, 1, 8, 8, 20, 160), A('sway', 0.12, 1, 0, 8, 10, 1)); };
  R.anemone = function (d, v) { d.L(arc(10, 1, 3, 3.4, 0, 180) + ' 7,1 13,1', null, 1); for (var i = 0; i < 7; i++) { var x = 7.4 + i * 0.9; d.P(pts([x, 4, x + (i - 3) * 1.2, 9]), A('sway', 0.4, 1.6, i, 4, x, 4)); } };
  R.sponge = function (d, v) { for (var i = 0; i < 3; i++) { var x = 6 + i * 4, h = 8 + (i % 2) * 5; d.L(pts([x - 1.2, 1, x - 1.2, h]) + '|' + pts([x + 1.2, 1, x + 1.2, h]) + '|' + arc(x, h, 1.2, 0.5, 0, 360), A('sway', 0.04, 0.8, i, 10, x, 1), 0.9); } d.P(O(10, 16, 0.3) + '|' + O(14, 17, 0.3), A('particle', 0.4, 1, 0, 4, 0, 0)); };
  R.kelp = function (d, v) { var fn = K.fn('seaweed'); fn && fn(d); };
  R.seagrass = R.kelp;
  R.mushroomR = function (d, v) { var fn = K.fn('mushroom'); fn && fn(d); };
  R.mushrooms = function (d, v) { for (var i = 0; i < 3; i++) { var x = 5 + i * 5, h = 4 + (i % 2) * 3; d.L(pts([x - 0.6, 1, x - 0.6, h]) + '|' + pts([x + 0.6, 1, x + 0.6, h]) + '|' + arc(x, h, 2.4 - (i % 2) * 0.4, 2, 0, 180) + ' ' + f2(x - 2.4) + ',' + h + ' ' + f2(x + 2.4) + ',' + h, A('sway', 0.06, 1, i, 6, x, 1), 0.8); } d.P(O(10, 10, 0.3), A('particle', 0.3, 0.6, 0, 6, 0, 0), 1.3); };
  R.fungus = R.mushrooms;
  R.spores = function (d, v) { for (var i = 0; i < 9; i++) d.P(O(2 + (i * 41 % 16), 2 + (i * 23 % 14), 0.3), A('particle', 0.6, 0.5 + (i % 3) * 0.15, i, 10, 0, 0), 1.5); };
  R.cactusR = function (d, v) { var fn = K.fn('cactus'); fn && fn(d); };
  R.rockR = function (d, v) { var fn = K.fn('rock'); fn && fn(d); };
  R.boulder = function (d, v) { d.L(pts([2, 1, 3, 7, 7, 11, 13, 11, 17, 7, 18, 1, 2, 1]), null, 1.1); d.P(pts([7, 11, 9, 6, 8, 1]) + '|' + pts([13, 11, 12, 7]), null); d.H([[12, 1], [18, 1], [17, 7], [13, 9]], null, 1, 70); };
  R.pebbles = function (d, v) { for (var i = 0; i < 5; i++) d.L(arc(4 + i * 3, 1.6 + (i % 2) * 0.6, 1.2 + (i % 3) * 0.4, 0.8, 0, 360), null, 0.7); };
  R.cliff = function (d, v) { d.L(pts([1, 1, 1, 15, 6, 16, 9, 14, 11, 15, 11, 9, 13, 7, 14, 4, 19, 1]), null, 1.1); d.H([[1.4, 1], [1.4, 14], [6, 15], [9, 13], [10.6, 8.6], [10, 1]], null, 1.4, 70); d.P(pts([3, 16, 3.4, 18]) + '|' + pts([7, 16, 7.6, 17.6]), A('sway', 0.3, 1.4, 0, 2, 5, 16)); };
  R.outcrop = R.cliff;
  R.mountainR = function (d, v) { var fn = K.fn('mountain'); fn && fn(d); };
  R.volcano = function (d, v) { d.L(pts([1, 1, 7, 12, 13, 12, 19, 1]), null, 1.1); d.L(pts([7, 12, 8.6, 11, 10, 12.4, 11.4, 11, 13, 12]), A('pulse', 0.1, 1.6, 0, 1, 10, 12), 0.8); d.L(O(10, 15, 1.6) + '|' + O(11.6, 17.6, 2.2), A('particle', 0.8, 0.6, 0, 6, 0, 0), 0.8); d.P(pts([9, 11.4, 8, 7, 9, 3]) + '|' + pts([11.6, 11.4, 12.6, 6]), A('wave', 0.3, 1.4, 0, 3, 10, 10), 1.3); };
  R.crater = function (d, v) { d.L(arc(10, 3, 8, 2.6, 0, 360) + '|' + arc(10, 3, 5, 1.4, 180, 360), null, 1); d.P(O(10, 5, 0.6) + '|' + O(11, 7, 0.8), A('particle', 0.6, 0.6, 0, 6, 0, 0)); };
  R.lake = function (d, v) { d.L(arc(10, 4, 8, 3, 0, 360), null, 1); d.P(wave(5, 15, 4, 0.3, 3) + '|' + wave(6, 13, 2.6, 0.3, 2.4), A('wave', 0.3, 1.2, 0, 2, 10, 4)); d.P(pts([4, 7, 4, 11]) + '|' + pts([5, 7, 5.6, 10]), A('sway', 0.3, 1.4, 0, 2, 4, 7)); };
  R.pool = R.lake; R.puddle = function (d, v) { d.L(arc(10, 3, 6, 1.6, 0, 360), null, 0.9); d.P(arc(10, 3, 2, 0.6, 0, 360) + '|' + arc(10, 3, 4, 1.1, 0, 360), A('pulse', 0.3, 1.6, 0, 1, 10, 3)); d.P(pts([10, 13, 10, 11.4]), A('particle', -0.4, 1.6, 0, -9, 0, 0), 1.2); };
  R.river = function (d, v) { d.L(pts([1, 18]) + ' ' + wave(1, 19, 9, 3, 0.7), null, 0.9); d.L(wave(1, 19, 5, 3, 0.7), null, 0.9); d.P(wave(4, 9, 7, 0.4, 2) + '|' + wave(11, 16, 7.4, 0.4, 2), A('drift', 1.4, 1, 0, 18, 1, 0)); };
  R.waterfallR = function (d, v) { var fn = K.fn('waterfall'); fn && fn(d); };
  R.ice = function (d, v) { d.L(pts([2, 3, 4, 8, 10, 9.4, 16, 8, 18, 3, 2, 3]), A('bob', 0.15, 0.6), 1); d.P(pts([6, 6, 9, 4.6, 11, 6.6]) + '|' + pts([12, 7.6, 14, 5.4]), A('bob', 0.15, 0.6)); d.P(wave(0, 20, 2.6, 0.3, 3), A('wave', 0.2, 1, 0, 2, 10, 2)); d.P(star(14, 11.6, 1, 0.3, 4), A('pulse', 0.6, 2, 0, 1, 14, 11.6), 1.3); };
  R.icefloe = R.ice;
  R.snowdrift = function (d, v) { d.L(arc(6, 1, 6, 3.4, 0, 180) + ' ' + arc(14, 1, 5, 4.4, 180, 0), null, 0.9); d.P(O(4, 9, 0.3) + '|' + O(10, 12, 0.3) + '|' + O(15, 8, 0.3) + '|' + O(7, 15, 0.3), A('particle', -0.6, 0.6, 0, -12, 0, 0), 1.4); };
  R.dunes = function (d, v) { var fn = K.fn('dune'); fn && fn(d); };
  R.hills = function (d, v) { var fn = K.fn('hill'); fn && fn(d); };
  R.meadow = function (d, v) { d.L(pts([0, 1, 20, 1]), null, 0.7); for (var i = 0; i < 10; i++) d.P(pts([1 + i * 2, 1, 1.4 + i * 2, 3.4 + (i % 3)]), A('sway', 0.3, 1.4, i, 3, 1 + i * 2, 1)); for (var j = 0; j < 3; j++) d.P(star(4 + j * 6, 6 + (j % 2), 1, 0.4, 5), A('sway', 0.2, 1.4, j, 4, 4 + j * 6, 1), 0.8); };
  R.field = R.meadow;
  R.roots = function (d, v) { d.L(pts([10, 18, 10, 12]), null, 1); d.L(pts([10, 12, 6, 8, 4, 2]) + '|' + pts([10, 12, 14, 7, 17, 4]) + '|' + pts([10, 12, 10.6, 6, 9, 1]) + '|' + pts([6, 8, 2, 7]), A('sway', 0.03, 0.6, 0, 10, 10, 12), 0.9); };
  R.thorn = function (d, v) { d.L(wave(1, 19, 8, 2, 1.4), A('sway', 0.05, 0.8, 0, 10, 10, 8), 1); for (var i = 0; i < 6; i++) d.P(pts([2 + i * 3, 8 + Math.sin(i) * 1.8, 2.6 + i * 3, 10 + Math.sin(i) * 1.8]), A('sway', 0.05, 0.8, 0, 10, 10, 8)); };
  R.leafR = function (d, v) { var fn = K.fn('leaf'); fn && fn(d); };
  R.leaves = function (d, v) { for (var i = 0; i < 5; i++) d.L(arc(3 + i * 3.4, 16 - (i % 2) * 4, 1.2, 0.6, 0, 360), A('particle', -0.9, 0.5, i, -14, 0, 0), 0.7); };
  R.petals = R.leaves;
  R.islandR = function (d, v) { var fn = K.fn('island'); fn && fn(d); };

  // ============ НЕБО И ПОГОДА ============
  function horizon(d) { d.P(pts([0, 1, 20, 1])); }
  R.skyday = function (d, v) { sunH(d, 15, 14, 2.4); d.L(arc(5, 11, 3, 1.6, 0, 180) + ' 2,11 8,11', A('drift', 0.4, 1, 0, 20, 0, 0), 0.7); horizon(d); };
  function sunH(d, x, y, r) { x = x || 10; y = y || 10; r = r || 3.6; d.L(O(x, y, r), A('pulse', 0.04, 0.6, 0, 1, x, y)); for (var i = 0; i < 8; i++) { var a = i * PI / 4; d.P(pts([x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1), x + Math.cos(a) * (r + 2.4), y + Math.sin(a) * (r + 2.4)]), A('spin', 0.1, 1, 0, 1, x, y)); } }
  R.sunS = function (d) { sunH(d, 10, 10, 3.6); };
  R.sunset = function (d, v) { d.L(arc(10, 1, 5, 5, 0, 180), A('pulse', 0.03, 0.5, 0, 1, 10, 1)); for (var i = 0; i < 3; i++) d.P(pts([1 + i * 2, 3 + i * 2.6, 19 - i * 2, 3 + i * 2.6]), A('drift', 0.3, 1, i, 20, 0, 0)); horizon(d); d.L(pts([2, 13, 4, 12, 6, 13]) + '|' + pts([12, 15, 13.4, 14, 14.8, 15]), A('drift', 0.6, 1, 0, 20, 0, 0), 0.6); };
  R.sunrise = R.sunset;
  R.dusk = function (d, v) { d.L(arc(10, 1, 4, 3, 0, 180), A('pulse', 0.03, 0.5, 0, 1, 10, 1), 0.7); for (var i = 0; i < 5; i++) d.P(O(2 + i * 4, 12 + (i % 2) * 4, 0.25), A('pulse', 0.6, 1.4, i, 1, 2 + i * 4, 13), 1.4); horizon(d); };
  R.night = function (d, v) { d.L(arc(14, 14, 3, 3, -60, 140) + ' ' + arc(15.4, 14.6, 2.4, 2.4, 130, -50), A('pulse', 0.03, 0.4, 0, 1, 14, 14)); for (var i = 0; i < 7; i++) d.P(star(2 + (i * 37 % 16), 4 + (i * 23 % 14), 0.6, 0.2, 4), A('pulse', 0.5, 1 + (i % 3) * 0.4, i, 1, 2 + (i * 37 % 16), 4 + (i * 23 % 14)), 1.2); horizon(d); };
  R.starsR = function (d, v) { var fn = K.fn('stars'); fn && fn(d); };
  R.moonR = function (d, v) { var fn = K.fn('moon'); fn && fn(d); };
  R.cloudR = function (d, v) { var fn = K.fn('cloud'); fn && fn(d); };
  R.clouds = function (d, v) { d.L(arc(5, 13, 3.4, 1.8, 0, 180) + ' 1.6,13 8.4,13', A('drift', 0.5, 1, 0, 22, 0, 0), 0.8); d.L(arc(13, 7, 4.4, 2.4, 0, 180) + ' 8.6,7 17.4,7', A('drift', 0.35, 1, 3, 22, 0, 0), 0.8); };
  R.storm = function (d, v) { d.L(arc(10, 13, 7, 3.4, 0, 180) + ' 3,13 17,13', A('drift', 0.2, 1, 0, 22, 0, 0)); d.H([[4, 13], [16, 13], [14, 15], [6, 15]], null, 0.8, 0); d.L(pts([10, 12.6, 8.4, 8.6, 10.6, 8.4, 8.6, 3.4]), A('pulse', 0.1, 9, 0, 1, 10, 8), 0.9); for (var i = 0; i < 5; i++) d.P(pts([4 + i * 3, 11, 3.4 + i * 3, 9.6]), A('particle', -1, 1.6, i, -10, 0, 0)); };
  R.blizzard = function (d, v) { for (var i = 0; i < 10; i++) d.P(pts([1 + (i * 37 % 18), 3 + (i * 23 % 15), 2 + (i * 37 % 18), 2.6 + (i * 23 % 15)]), A('particle', -1.2, 0.9, i, -12, 0, 0), 1.3); d.P(wave(0, 20, 12, 0.6, 2) + '|' + wave(0, 20, 6, 0.6, 2), A('drift', 2, 1, 0, 20, 0, 0)); };
  R.aurora = function (d, v) { for (var i = 0; i < 3; i++) d.P(wave(1, 19, 11 + i * 2.4, 1.6, 1.3), A('wave', 0.8, 0.5, i, 4, 10, 12), 1.2 - i * 0.2); for (var j = 0; j < 5; j++) d.P(pts([3 + j * 3.4, 10, 3.6 + j * 3.4, 15]), A('wave', 0.8, 0.5, j, 4, 10, 12)); horizon(d); };
  R.meteor = function (d, v) { d.L(O(14, 6, 1.4), A('drift', 2, 1, 0, 24, 0, 0)); d.P(pts([13, 7, 3, 15]) + '|' + pts([13.4, 7.6, 5, 15.4]), A('drift', 2, 1, 0, 24, 0, 0)); d.P(O(10, 6, 0.3), A('pulse', 0.6, 2, 0, 1, 10, 6), 1.4); };
  R.comet = R.meteor;
  R.galaxy = function (d, v) { var p = []; for (var i = 0; i <= 50; i++) { var a = i / 50 * PI * 3, r = 0.6 + i / 50 * 7; p.push(10 + Math.cos(a) * r, 10 + Math.sin(a) * r * 0.6); } d.L(pts(p), A('spin', 0.08, 1, 0, 1, 10, 10), 0.8); d.P(O(10, 10, 1), A('pulse', 0.3, 1.4, 0, 1, 10, 10), 1.4); };
  R.space = function (d, v) { var fn = K.fn('planet'); fn && fn(d); for (var i = 0; i < 6; i++) d.P(star(2 + (i * 37 % 16), 2 + (i * 53 % 16), 0.5, 0.15, 4), A('pulse', 0.5, 1.2, i, 1, 2 + (i * 37 % 16), 2 + (i * 53 % 16)), 1.2); };
  R.rainbow = function (d, v) { for (var i = 0; i < 3; i++) d.P(arc(10, 1, 8 - i * 1.4, 8 - i * 1.4, 0, 180), A('pulse', 0.02, 0.8, i, 1, 10, 1), 1.2); };
  R.godrays = function (d, v) { for (var i = 0; i < 5; i++) d.P(pts([6 + i * 2, 19, 2 + i * 4, 1]), A('pulse', 0.08, 0.6, i, 1, 6 + i * 2, 19), 1.2); };

  // ============ ЭФФЕКТЫ ============
  R.laser = function (d, v) { d.L(pts([1, 10, 19, 10]), A('pulse', 0.02, 12, 0, 1, 10, 10), 1.1); d.P(pts([1, 10.8, 19, 10.8]) + '|' + pts([1, 9.2, 19, 9.2]), A('jitter', 0.2, 1.6)); d.L(O(19, 10, 1.2), A('pulse', 0.4, 6, 0, 1, 19, 10), 0.7); };
  R.beam = R.laser;
  R.plasma = function (d, v) { d.L(O(10, 10, 3.4), A('pulse', 0.15, 5, 0, 1, 10, 10)); d.P(star(10, 10, 6, 3.6, 7), A('spin', 1.4, 1, 0, 1, 10, 10)); d.P(O(10, 10, 6.4), A('jitter', 0.2, 2)); };
  R.tracer = function (d, v) { d.P(pts([1, 8, 7, 9]) + '|' + pts([5, 11, 12, 12]) + '|' + pts([9, 6, 16, 7]), A('drift', 5, 1, 0, 26, 0, 0), 1.3); };
  R.muzzle = function (d, v) { d.L(star(10, 10, 5.4, 1.6, 6), A('pulse', 0.4, 9, 0, 1, 10, 10)); d.P(O(10, 10, 1.4), A('pulse', 0.4, 9, 0, 1, 10, 10), 1.4); };
  R.flash = R.muzzle;
  R.impact = function (d, v) { d.L(star(10, 6, 4.4, 1.6, 8), A('pulse', 0.25, 4, 0, 1, 10, 6)); for (var i = 0; i < 5; i++) d.P(pts([10, 6, 10 + Math.cos(i * 1.2) * 7, 6 + Math.sin(i * 1.2) * 7]), A('particle', 0.4, 2.2, i, 4, 0, 0)); d.P(pts([1, 1, 19, 1]), null); };
  R.hit = R.impact;
  R.burst = function (d, v) { for (var i = 0; i < 10; i++) { var a = i * PI / 5; d.P(pts([10 + Math.cos(a) * 2, 10 + Math.sin(a) * 2, 10 + Math.cos(a) * 6, 10 + Math.sin(a) * 6]), A('pulse', 0.4, 3, 0, 1, 10, 10), 1.2); } };
  R.ember = function (d, v) { for (var i = 0; i < 8; i++) d.P(O(4 + (i * 37 % 12), 2 + (i * 17 % 6), 0.25), A('particle', 0.7, 0.8 + (i % 3) * 0.2, i, 14, 0, 0), 1.5); };
  R.embers = R.ember;
  R.steam = function (d, v) { for (var i = 0; i < 3; i++) d.L(arc(8 + i * 2, 3 + i * 4, 1.6 + i * 0.6, 1.2 + i * 0.4, 0, 360), A('particle', 0.6, 0.7, i, 10, 0, 0), 0.8); d.P(rect(7, 0.4, 13, 1.4)); };
  R.vortex = function (d, v) { for (var i = 0; i < 3; i++) d.L(arc(10, 10, 2 + i * 2.4, 1.6 + i * 2, i * 40, 260 + i * 40), A('spin', 1.4 - i * 0.3, 1, 0, 1, 10, 10), 0.9 - i * 0.15); };
  R.tornado = function (d, v) { for (var i = 0; i < 6; i++) d.P(arc(10 + Math.sin(i) * 0.8, 2 + i * 3, 1 + i * 1.2, 0.6 + i * 0.3, 0, 360), A('wave', 0.6, 3, i, 4, 10, 1), 1.1); };
  R.ripple = function (d, v) { for (var i = 0; i < 3; i++) d.P(arc(10, 4, 2 + i * 2.6, 0.7 + i * 0.9, 0, 360), A('pulse', 0.2, 1.4, i * 1.4, 1, 10, 4), 1.1 - i * 0.2); };
  R.ripples = R.ripple;
  R.wake = function (d, v) { d.P(pts([18, 8, 2, 5]) + '|' + pts([18, 8, 2, 11]), A('wave', 0.4, 2, 0, 3, 18, 8)); d.L(O(18, 8, 0.8), A('bob', 0.3, 1.2), 0.8); };
  R.foam = function (d, v) { d.P(wave(0, 20, 3, 0.6, 4), A('wave', 0.4, 1.4, 0, 2, 10, 3), 1.2); for (var i = 0; i < 6; i++) d.P(O(1.6 + i * 3.4, 4 + (i % 2), 0.4), A('particle', 0.3, 1, i, 3, 0, 0)); };
  R.spray = R.foam;
  R.crack = function (d, v) { d.L(pts([2, 18, 6, 13, 5, 9, 10, 6, 9, 2]) + '|' + pts([6, 13, 10, 13, 13, 16]) + '|' + pts([10, 6, 15, 7, 18, 3]), A('jitter', 0.04, 0.3), 0.8); };
  R.cracks = R.crack;
  R.scorch = function (d, v) { d.H([[3, 3], [17, 2], [16, 8], [4, 9]], A('pulse', 0.03, 1, 0, 1, 10, 5), 0.6, 20); d.P(O(10, 9, 0.6) + '|' + O(11, 11, 0.8), A('particle', 0.5, 0.7, 0, 6, 0, 0)); };
  R.glitch = function (d, v) { for (var i = 0; i < 5; i++) d.L(pts([2 + (i * 7 % 5), 3 + i * 3.2, 12 + (i * 3 % 7), 3 + i * 3.2]), A('jitter', 1.4, 2, i), 0.9); d.P(rect(3, 2, 17, 17), A('jitter', 0.4, 1.4)); };
  R.ink = function (d, v) { d.L(arc(10, 9, 5, 4, 0, 360), A('pulse', 0.15, 0.8, 0, 1, 10, 9)); for (var i = 0; i < 5; i++) { var a = i * 1.26; d.L(O(10 + Math.cos(a) * 7, 9 + Math.sin(a) * 6, 0.6 + (i % 2) * 0.4), A('pulse', 0.3, 0.8, i, 1, 10, 9), 0.7); } };
  R.vignette = function (d, v) { d.P(arc(10, 10, 9.4, 9.4, 0, 360) + '|' + arc(10, 10, 8, 8, 0, 360), A('pulse', 0.03, 0.8, 0, 1, 10, 10), 1.2); d.H([[1, 1], [5, 1], [1, 5]], null, 0.7, 45); d.H([[19, 19], [15, 19], [19, 15]], null, 0.7, 45); };
  R.scan = function (d, v) { d.L(pts([1, 10, 19, 10]), A('piston', 7, 0.8, 0, PI / 2), 0.9); d.P(rect(1, 2, 19, 18)); };
  R.ringfx = function (d, v) { for (var i = 0; i < 3; i++) d.P(O(10, 10, 2.4 + i * 2.6), A('pulse', 0.2, 2, i, 1, 10, 10), 1.1 - i * 0.2); };
  R.shield2 = function (d, v) { d.L(arc(10, 2, 8, 9, 0, 180), A('pulse', 0.04, 2, 0, 1, 10, 2)); d.P(star(10, 6, 2, 2, 6), A('pulse', 0.1, 3, 0, 1, 10, 6)); d.P(arc(10, 2, 6, 7, 0, 180), A('jitter', 0.1, 1)); };
  R.heal = function (d, v) { for (var i = 0; i < 4; i++) d.P(pts([4 + i * 4, 3, 4 + i * 4, 5]) + '|' + pts([3 + i * 4, 4, 5 + i * 4, 4]), A('particle', 0.7, 0.8, i, 12, 0, 0), 1.3); d.P(arc(10, 2, 6, 1.2, 0, 360), A('pulse', 0.2, 1.4, 0, 1, 10, 2)); };
  R.levelup = function (d, v) { d.L(pts([10, 4, 10, 15]) + '|' + pts([6, 11, 10, 15, 14, 11]), A('bob', 0.8, 2)); d.P(star(4, 6, 1, 0.3, 4) + '|' + star(16, 9, 1, 0.3, 4), A('pulse', 0.5, 3, 0, 1, 10, 8), 1.3); };
  R.speech = function (d, v) { d.L(rr(3, 7, 17, 16, 2) + '|' + pts([6, 7, 5, 4, 9, 7]), A('bob', 0.2, 1.2)); d.P(pts([6, 13, 14, 13]) + '|' + pts([6, 10.4, 12, 10.4]), A('bob', 0.2, 1.2)); };
  R.zzz = function (d, v) { d.P('8,8 10,8 8,6 10,6|11,12 13,12 11,10 13,10|14,16 16.4,16 14,13.6 16.4,13.6', A('particle', 0.3, 0.6, 0, 4, 0, 0), 1.2); };
  R.drops = function (d, v) { for (var i = 0; i < 5; i++) d.L(pts([4 + i * 3, 16 - (i % 2) * 3]) + ' ' + arc(4 + i * 3, 15 - (i % 2) * 3, 0.6, 0.7, 0, -180), A('particle', -1, 1.2, i, -14, 0, 0), 0.6); };
  R.notes = function (d, v) { d.L(O(6, 6, 1, 0.8) + '|' + pts([7, 6, 7, 12, 9, 11]), A('particle', 0.4, 0.7, 0, 6, 0, 0), 0.8); d.L(O(13, 9, 1, 0.8) + '|' + pts([14, 9, 14, 15, 16, 14]), A('particle', 0.4, 0.7, 1.4, 6, 0, 0), 0.8); };
  R.confetti = function (d, v) { for (var i = 0; i < 9; i++) d.P(pts([2 + (i * 37 % 16), 4 + (i * 23 % 13), 2.8 + (i * 37 % 16), 4.6 + (i * 23 % 13)]), A('particle', -0.8, 0.7, i, -12, 0, 0), 1.3); };
  R.targetmark = function (d, v) { d.L(O(10, 10, 5) + '|' + O(10, 10, 2.6), A('pulse', 0.08, 2, 0, 1, 10, 10), 0.8); d.P(pts([10, 2, 10, 6]) + '|' + pts([10, 14, 10, 18]) + '|' + pts([2, 10, 6, 10]) + '|' + pts([14, 10, 18, 10]), A('spin', 0.2, 1, 0, 1, 10, 10)); d.P(O(10, 10, 0.4), null, 1.4); };
  R.crosshair = R.targetmark;
  R.beacon = function (d, v) { d.L(pts([8, 1, 9, 8, 11, 8, 12, 1]), null, 1); d.L(O(10, 9, 1), A('pulse', 0.3, 2.6, 0, 1, 10, 9)); d.P(pts([10, 10, 10, 19]), A('pulse', 0.1, 1.4, 0, 1, 10, 14), 1.1); for (var i = 1; i < 3; i++) d.P(O(10, 9, i * 2.6), A('pulse', 0.3, 1.4, i, 1, 10, 9)); };
  R.shadow = function (d, v) { d.H([[4, 1], [16, 1], [14, 3], [6, 3]], A('pulse', 0.06, 0.6, 0, 1, 10, 2), 0.8, 0); };
  R.lightpool = function (d, v) { d.P(arc(10, 2, 7, 1.6, 0, 360), A('pulse', 0.08, 1.4, 0, 1, 10, 2)); d.P(pts([7, 17, 3, 2]) + '|' + pts([13, 17, 17, 2]), A('pulse', 0.06, 1.4, 0, 1, 10, 9)); d.L(arc(10, 17, 3, 1, 180, 360), null, 0.8); };
  R.headlight = function (d, v) { d.L(O(4, 8, 1.6), null, 0.8); d.P(pts([5.4, 9.4, 19, 13]) + '|' + pts([5.4, 6.6, 19, 3]), A('pulse', 0.06, 2, 0, 1, 5, 8), 1.1); };
  R.soul = function (d, v) { d.L(arc(10, 11, 3, 3.6, 200, 340) + ' ' + pts([13, 11, 12, 7, 11, 5, 10, 3.4, 9, 5, 8, 7, 7, 11]), A('bob', 0.8, 0.9), 0.8); d.P(O(9, 11.4, 0.3) + '|' + O(11, 11.4, 0.3), A('bob', 0.8, 0.9), 1.3); d.P(O(10, 9, 5.4), A('pulse', 0.15, 1.4, 0, 1, 10, 9)); };
  R.wisp = R.soul;
  R.dustR = function (d, v) { var fn = K.fn('dust'); fn && fn(d); };

  // ============ ВОКСЕЛИ / ПЛИТКИ ============
  // кубик в изометрии + узор грани: 'brick'|'stone'|'grass'|'wood'|'ice'|'sand'|'moss'|'glass'|'metal'|'dirt'|'lava'|'water'|'plain'
  function cube(d, pat) {
    var T = [[10, 17], [16.6, 13.6], [10, 10.2], [3.4, 13.6]], Lf = [[3.4, 13.6], [10, 10.2], [10, 2.4], [3.4, 6]], Rt = [[10, 10.2], [16.6, 13.6], [16.6, 6], [10, 2.4]];
    function pp(a) { return pts([].concat.apply([], a.concat([a[0]]))); }
    d.L(pp(T) + '|' + pp(Lf) + '|' + pp(Rt), A('bob', 0.25, 0.9), 0.9);
    var B = A('bob', 0.25, 0.9);
    if (pat === 'brick') { d.P(pts([3.4, 9.8, 10, 6.2]) + '|' + pts([10, 6.2, 16.6, 9.8]) + '|' + pts([6.7, 11.9, 6.7, 8]) + '|' + pts([6.7, 7.9, 6.7, 4.2]) + '|' + pts([13.3, 11.9, 13.3, 8]) + '|' + pts([13.3, 7.9, 13.3, 4.2]), B); }
    else if (pat === 'stone') d.P(O(6.4, 8.4, 1.2, 0.9) + '|' + O(13.4, 7.6, 1.4, 1) + '|' + O(10, 13.6, 1.6, 0.8), B);
    else if (pat === 'grass') { d.P(pts([3.4, 11.6, 10, 8.2, 16.6, 11.6]), B); for (var i = 0; i < 5; i++) d.P(pts([5 + i * 2.4, 14.4 + (i % 2), 5.2 + i * 2.4, 16 + (i % 2)]), A('sway', 0.3, 1.6, i, 2, 5 + i * 2.4, 14.4)); }
    else if (pat === 'wood') d.P(pts([3.4, 8.2, 10, 4.6]) + '|' + pts([3.4, 10.8, 10, 7.2]) + '|' + pts([10, 4.6, 16.6, 8.2]) + '|' + pts([10, 7.2, 16.6, 10.8]) + '|' + arc(10, 13.6, 2, 1, 0, 360), B);
    else if (pat === 'ice' || pat === 'glass') d.P(pts([5, 11, 7.6, 8.6]) + '|' + pts([12, 11.6, 15, 9]) + '|' + pts([8, 14.4, 12, 15.4]), A('pulse', 0.06, 2, 0, 1, 10, 10));
    else if (pat === 'sand' || pat === 'dirt') d.P(O(6, 9, 0.2) + '|' + O(7.6, 6, 0.2) + '|' + O(13, 9.6, 0.2) + '|' + O(14.4, 7, 0.2) + '|' + O(11, 13.6, 0.2) + '|' + O(8.6, 14.4, 0.2), B, 1.5);
    else if (pat === 'moss') { d.P(wave(3.4, 16.6, 12.4, 0.5, 3), B); d.P(O(7, 14.4, 0.4) + '|' + O(13, 14, 0.4), A('pulse', 0.4, 2, 0, 1, 10, 14), 1.3); }
    else if (pat === 'metal') d.P(O(4.6, 12, 0.3) + '|' + O(8.8, 10, 0.3) + '|' + O(11.2, 10, 0.3) + '|' + O(15.4, 12, 0.3) + '|' + O(4.6, 6.6, 0.3) + '|' + O(15.4, 6.6, 0.3), B, 1.3);
    else if (pat === 'lava') d.P(pts([4, 11, 6, 9, 8, 10, 9.4, 7]) + '|' + pts([11, 6, 13, 9, 15, 8]), A('pulse', 0.1, 2, 0, 1, 10, 9), 1.2);
    else if (pat === 'water') d.P(wave(5, 15, 13.6, 0.4, 2), A('wave', 0.3, 1.4, 0, 2, 10, 13.6));
    else if (pat === 'coral') d.P(pts([7, 13.6, 8, 15.4]) + '|' + pts([12, 13.4, 11.4, 15.6]), A('sway', 0.3, 1.4, 0, 2, 10, 13.6));
  }
  ['brick', 'stone', 'grass', 'wood', 'ice', 'glass', 'sand', 'dirt', 'moss', 'metal', 'lava', 'water', 'coral', 'plain'].forEach(function (p) { R['cube_' + p] = function (d) { cube(d, p); }; });

  // ============ ПЕРЕНОС ГОТОВЫХ 141 РИСУНКОВ ============
  root.ChalkLib.items.forEach(function (it) { var f = function (d) { var fn = K.fn(it.id); fn && fn(d); }; f.B = K.B(it.id); R['L_' + it.id] = f; });

  // ============ ПРИМЕТЫ (поверх основы) ============
  var M = {
    glow: function (d) {                                      // свечение: короткие лучики по краям, мерцают вразнобой
      var R4 = [[2.2, 16.5, -1, 1], [17.8, 16.5, 1, 1], [1.6, 6, -1, 0], [18.4, 6, 1, 0]];
      R4.forEach(function (r, i) { var x = r[0], y = r[1], sx = r[2], up = r[3];
        d.P(f2(x) + ',' + f2(y) + ' ' + f2(x + sx * 1.3) + ',' + f2(y + (up ? 1.1 : 0)), A('pulse', 0.25, 1.3 + i * 0.27, i * 1.7, 1, x, y)); });
    },
    halo: function (d) { d.L(arc(10, 19, 2.4, 0.6, 0, 360), A('pulse', 0.12, 1.6, 0, 1, 10, 19), 0.6); },
    crown: function (d) { d.L(pts([8, 17.4, 8, 19.4, 9, 18.4, 10, 19.8, 11, 18.4, 12, 19.4, 12, 17.4, 8, 17.4]), A('pulse', 0.05, 2, 0, 1, 10, 18), 0.7); },
    horns: function (d) { d.L(pts([8, 16, 6.6, 19]) + '|' + pts([12, 16, 13.4, 19]), null, 0.7); },
    wings: function (d) { d.L(pts([7, 11, 1.6, 15, 2.6, 10, 7, 9]), A('flap', 0.35, 5, 0, 1, 10, 10), 0.7); d.L(pts([13, 11, 18.4, 15, 17.4, 10, 13, 9]), A('flap', 0.35, 5, 0, 1, 10, 10), 0.7); },
    eyes: function (d) { d.P(O(8.4, 15, 0.35) + '|' + O(11.6, 15, 0.35), A('pulse', 0.6, 2.4, 0, 1, 10, 15), 1.6); },
    sparks: function (d) { d.P(star(3, 16, 1, 0.3, 4) + '|' + star(17, 4, 1, 0.3, 4), A('pulse', 0.6, 3, 0, 1, 10, 10), 1.3); },
    fire: function (d) { d.P(pts([14, 1, 15, 4, 16, 2.6, 17, 5, 18, 1]), A('flame', 0.5, 5, 0, 2, 16, 1), 1); },
    smoke: function (d) { d.P(O(15, 14, 1) + '|' + O(16, 16.4, 1.4), A('particle', 0.6, 0.8, 0, 5, 0, 0)); },
    broken: function (d) { d.P(pts([6, 16, 9, 12, 8, 9, 11, 6]), A('jitter', 0.05, 0.4), 0.9); d.L(arc(16, 1.6, 1.2, 0.6, 0, 360), null, 0.6); },
    frost: function (d) { d.P(star(4, 15, 1.2, 1.2, 3, 90) + '|' + star(16, 16, 1, 1, 3, 90), A('spin', 0.1, 1, 0, 1, 10, 15), 1); },
    bubbles: function (d) { d.P(O(15, 12, 0.5) + '|' + O(16, 15, 0.4) + '|' + O(15.4, 18, 0.3), A('particle', 0.4, 0.8, 0, 6, 0, 0), 1); },
    water: function (d) { d.P(wave(0, 20, 1.2, 0.3, 4), A('wave', 0.3, 1.4, 0, 2, 10, 1)); },
    snow: function (d) { d.P(O(3, 16, 0.25) + '|' + O(9, 18, 0.25) + '|' + O(16, 17, 0.25), A('particle', -0.4, 0.6, 0, -14, 0, 0), 1.4); },
    rain: function (d) { d.P(pts([4, 18, 3.6, 16.6]) + '|' + pts([11, 18.4, 10.6, 17]) + '|' + pts([17, 18, 16.6, 16.6]), A('particle', -0.6, 1.6, 0, -16, 0, 0)); },
    neon: function (d) { d.P(rect(1, 1, 19, 19), A('pulse', 0.02, 7, 0, 1, 10, 10)); },
    big: null, small: null, dead: function (d) { d.P(pts([8, 15, 9, 16]) + '|' + pts([9, 15, 8, 16]) + '|' + pts([11, 15, 12, 16]) + '|' + pts([12, 15, 11, 16])); },
    gold: function (d) { d.P(star(16, 17, 1.2, 0.3, 4) + '|' + star(4, 12, 0.8, 0.2, 4), A('pulse', 0.6, 2.6, 0, 1, 10, 14), 1.3); },
    armor: function (d) { d.H([[8, 6], [12, 6], [12.4, 11], [7.6, 11]], null, 0.7, 60); },
    lights: function (d) { d.P(O(4, 16, 0.4) + '|' + O(16, 16, 0.4), A('pulse', 0.6, 5, 0, 1, 10, 16), 1.5); },
    rust: function (d) { d.P(O(5, 5, 0.3) + '|' + O(14, 8, 0.4) + '|' + O(8, 12, 0.3) + '|' + O(12, 3, 0.3)); },
    hood: function (d) { d.L(arc(10, 15.5, 2.3, 2.6, 200, -20), A('sway', 0.04, 1.4, 0, 3, 10, 15), 0.6); },
    skull: function (d) { d.P(O(16, 17, 1.2) + '|' + O(15.6, 17.2, 0.25) + '|' + O(16.4, 17.2, 0.25)); }
  };

  // ============ ДАННЫЕ ИГР ============
  // строка рецепта: 'имя[*масштаб][@dx,dy][+примета…]' , несколько частей через ';' (сцена), движение объекта — код после '~'
  var BANIM = { w: ['walk', 0.18, 3], s: ['sway', 0.05, 0.9, 0, 10, 10, 1], b: ['bob', 0.5, 1.1], f: ['bob', 0.8, 1.6], p: ['pulse', 0.04, 1.2, 0, 1, 10, 9], r: ['spin', 0.4, 1, 0, 1, 10, 10], d: ['drift', 0.8, 1, 0, 16, 2, 0], j: ['jitter', 0.08, 1.4], g: ['swing', 0.06, 1.2, 0, 1, 10, 19], v: ['wave', 0.3, 2, 0, 6, 10, 9], o: ['orbit', 0.6, 0.8], c: ['bob', 0.1, 6] };
  var G = root.ChalkGamesData || []; // [{k, t, s:'ru\trecipe~anim\n…'}]
  var games = G.map(function (g) { var rows = g.s.split('\n'); return { key: g.k, title: g.t, rows: rows, n: rows.length }; });
  function item(gi, i) { var r = games[gi].rows[i].split('\t'); return { ru: r[0], r: r[1] || 'L_rock' }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
  function draw(cs, gi, i, o) {
    var it = item(gi, i), spec = it.r.split('~'), parts = spec[0].split(';'), bn = BANIM[spec[1]], v = hash(it.ru + i);
    var T = o.start || 0, sc = o.scale || 1;
    for (var k = 0; k < parts.length; k++) {
      var m = /^!?([A-Za-z0-9_]+)(?:\*([\d.]+))?(?:@(-?[\d.]+),(-?[\d.]+))?((?:\+[a-z]+)*)$/.exec(parts[k]); if (!m) continue;
      var fn = R[m[1]] || R.L_rock, s2 = m[2] ? +m[2] : 1, dx = m[3] ? +m[3] : 0, dy = m[4] ? +m[4] : 0;
      // часть сцены масштабируется вокруг низа-центра своей коробки: (10,0)
      var px = (o.x || 0) + (dx + 10 - 10 * s2) * sc, py = (o.y || 0) + dy * sc;
      var lead = parts.length === 1 || parts[k].charAt(0) === '!' ;
      var B = lead ? (bn ? A.apply(null, bn) : (fn.B || null)) : null;
      var d = K.pen(cs, { x: px, y: py, scale: sc * s2, start: T, tag: o.tag, group: o.group || 0, B: B });
      fn(d, v);
      var marks = (m[5] || '').split('+'); for (var j = 1; j < marks.length; j++) if (M[marks[j]]) M[marks[j]](d);
      T = d.t();
    }
    K.done(); return T;
  }
  root.ChalkGames = { games: games.map(function (g) { return { key: g.key, title: g.title, n: g.n }; }), item: item, draw: draw, recipes: R, marks: M };
})(typeof window !== 'undefined' ? window : this);
