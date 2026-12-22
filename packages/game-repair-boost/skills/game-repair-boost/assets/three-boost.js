// ===== THREE BOOST 1.0 — вставлять ВНУТРЬ кода игры, в конец, где видны THREE, scene, camera, renderer. =====
// Каждая функция независима: брать только ту, на которую указал доктор.
const ThreeBoost = {
  // Бюджет ламп. Игра держит сколько угодно PointLight, а видеокарта считает только `slots` самых важных.
  // Лампы игры остаются на месте и продолжают мигать по своему коду, но сами не светят: светят слоты.
  // Число ламп не меняется — нет пересборки шейдеров и рывка. Вызывать lamps.update(dt) перед render.
  lamps(THREE, scene, camera, slots = 2) {
    const src = new Set(), A = new THREE.Vector3(), C = new THREE.Vector3(), F = new THREE.Vector3();
    const take = l => {
      if (src.has(l) || l.userData.boostSlot) return; let want = l.visible; src.add(l);
      Object.defineProperty(l, 'visible', { configurable: true, get: () => false, set: v => { want = v; } });
      l.userData.boostOn = () => { if (!want || !(l.intensity > 0)) return false; for (let p = l.parent; p; p = p.parent) { if (p === scene) return true; if (!p.visible) return false; } return false; };
    };
    const scan = () => scene.traverse(o => { if (o.isPointLight) take(o); }); scan();
    const pool = Array.from({ length: slots }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.userData.boostSlot = 1; scene.add(l); return { l, from: null, k: 0 }; });
    let again = 0;
    return { src, pool, update(dt = 1 / 60) {
      if ((again += dt) > 1) { again = 0; scan(); }
      camera.getWorldPosition(C); camera.getWorldDirection(F); const best = [];
      for (const l of src) {
        if (!l.userData.boostOn()) continue; l.getWorldPosition(A); const d = A.distanceTo(C), ahead = A.sub(C).dot(F);
        const r = l.distance || 40; if (ahead < -r) continue;
        let s = l.intensity * (l.color.r + l.color.g + l.color.b) * (r + 1) / (4 + d); if (pool.some(p => p.from === l)) s *= 1.35;
        best.push([s, l]);
      }
      best.sort((a, b) => b[0] - a[0]); const win = best.slice(0, slots).map(b => b[1]), e = 1 - Math.exp(-dt * 9);
      for (const p of pool) if (!win.includes(p.from)) { p.k += (0 - p.k) * e; if (p.k < .03 || !p.from) { p.from = win.find(l => !pool.some(q => q.from === l)) || null; p.k = 0; } } else p.k += (1 - p.k) * e;
      for (const p of pool) { const s = p.from; if (!s) { p.l.intensity = 0; continue; } s.getWorldPosition(p.l.position); scene.worldToLocal(p.l.position); p.l.color.copy(s.color); p.l.distance = s.distance; p.l.decay = s.decay; p.l.intensity = s.intensity * p.k; }
    } };
  },
  // Много DirectionalLight (солнце, подсветка, луна, молния) → две: самая сильная и сумма остальных по цвету и направлению.
  // Игра продолжает менять свои лампы сама. Вызывать suns.update() перед render. Свет чуть меняется — сравнить снимки compare.mjs.
  suns(THREE, scene) {
    const src = []; scene.traverse(o => { if (o.isDirectionalLight) src.push(o); }); if (src.length < 3) return { update() {} };
    const want = new Map(src.map(l => [l, l.visible])); for (const l of src) Object.defineProperty(l, 'visible', { configurable: true, get: () => false, set: v => want.set(l, v) });
    const mk = () => { const l = new THREE.DirectionalLight(0xffffff, 1); scene.add(l, l.target); return l; }, main = mk(), rest = mk();
    const A = new THREE.Vector3(), T = new THREE.Vector3(), D = new THREE.Vector3(), dirOf = l => { l.getWorldPosition(A); l.target.getWorldPosition(T); return A.sub(T).normalize(); };
    const lum = l => want.get(l) ? l.intensity * (l.color.r * .3 + l.color.g * .59 + l.color.b * .11) : 0; let top = null;
    return { main, rest, update() {
      let best = top; for (const l of src) if (!best || lum(l) > lum(best) * (l === top ? 1 : 1.25)) best = l; top = best;
      main.position.copy(dirOf(top)).multiplyScalar(50); main.color.copy(top.color); main.intensity = want.get(top) ? top.intensity : 0;
      D.set(0, 0, 0); let r = 0, g = 0, b = 0, n = 0; for (const l of src) { if (l === top) continue; const k = lum(l); if (!k) continue; D.addScaledVector(dirOf(l), k); n += k; r += l.color.r * l.intensity; g += l.color.g * l.intensity; b += l.color.b * l.intensity; }
      const m = Math.max(r, g, b); if (!n || !m) { rest.intensity = 0; return; }
      const len = D.length(); if (len > 1e-4) rest.position.copy(D).multiplyScalar(50 / len); rest.color.setRGB(r / m, g / m, b / m); rest.intensity = m * Math.max(.35, len / n);
    } };
  },
  // Одинаковые неподвижные предметы (одна geometry + один material) → один InstancedMesh. Передать явный список: без анимации, без своих кликов.
  instance(THREE, meshes) {
    const groups = new Map(), made = [];
    for (const m of meshes) { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || Array.isArray(m.material) || m.material.transparent || m.children.length) continue; m.updateWorldMatrix(true, false); const k = m.geometry.uuid + m.material.uuid; (groups.get(k) || groups.set(k, []).get(k)).push(m); }
    for (const g of groups.values()) {
      if (g.length < 3) continue; let root = g[0]; while (root.parent) root = root.parent;
      const I = new THREE.InstancedMesh(g[0].geometry, g[0].material, g.length); const inv = root.matrixWorld.clone().invert(), M = new THREE.Matrix4();
      g.forEach((m, i) => { I.setMatrixAt(i, M.multiplyMatrices(inv, m.matrixWorld)); m.removeFromParent(); });
      I.instanceMatrix.needsUpdate = true; I.computeBoundingSphere(); I.receiveShadow = g[0].receiveShadow; I.userData.from = g; root.add(I); made.push(I);
    } return made;
  },
  // Неподвижное не пересчитывать каждый кадр (updateMatrixWorld в профиле доктора). Только для того, что точно не двигается.
  freeze(root) { root.updateMatrixWorld(true); root.traverse(o => { o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; }); },
  // Собрать шейдеры за экраном загрузки, а не в бою. hidden — то, что появится позже (враги, взрывы).
  async warm(renderer, scene, camera, hidden = []) {
    const was = hidden.map(o => o.visible); hidden.forEach(o => { o.visible = true; });
    try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera); } finally { hidden.forEach((o, i) => { o.visible = was[i]; }); }
  },
  // Полная уборка предмета, который больше не нужен. shared — Set общих geometry/material/texture, их не трогать.
  drop(root, shared = new Set()) {
    root.removeFromParent(); root.traverse(o => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (shared.has(m)) continue; for (const k in m) if (m[k] && m[k].isTexture && !shared.has(m[k])) m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
  }
};
