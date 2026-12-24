// ===== ЗАПУСК: без чёрного экрана, кнопки-значки, меню ☰, бот-проверка (#bot, #bot-loss) =====
const S = { place: 0, side: 'enemy', random: false, seed: 1, rebuilds: 0 };
if (typeof document === 'undefined') { globalThis.__TENT = { createWorld, PLACES, S, SND }; }
else (() => {
  const $ = (q) => document.querySelector(q), HASH = location.hash.slice(1), BOT = HASH === 'bot' || HASH === 'bot-loss';
  let errors = 0, errList = [];
  addEventListener('error', (e) => { errors++; errList.push(String(e.message).slice(0, 120)); });
  addEventListener('unhandledrejection', (e) => { errors++; errList.push(String(e.reason).slice(0, 120)); });
  // ---- значки мест
  const strip = $('#pl'); strip.innerHTML = PLACES.map((p, i) => `<button class="pb" data-i="${i}" aria-label="${p.name}"><svg viewBox="0 0 24 24"><path d="${p.icon}"/></svg></button>`).join('');
  const mark = () => { for (const b of strip.children) b.classList.toggle('on', !S.random && +b.dataset.i === S.place); $('#rnd').classList.toggle('on', S.random); document.body.dataset.side = S.side; };
  strip.addEventListener('click', (e) => { const b = e.target.closest('.pb'); if (!b || !W) return; W.setPlace(+b.dataset.i); mark(); });
  $('#side').addEventListener('click', () => { S.side = S.side === 'enemy' ? 'ally' : 'enemy'; mark(); if (W && (!W.attack || W.attack.done)) S.pendingRun = true; });
  $('#rnd').addEventListener('click', () => { S.random = !S.random; mark(); S.pendingRun = true; });
  // ---- огонь и нитро
  let firing = false, idle = 0;
  const fire = $('#fire'), nitro = $('#nitro');
  const press = (el, on) => el.classList.toggle('dn', on);
  fire.addEventListener('pointerdown', (e) => { e.preventDefault(); firing = true; press(fire, true); idle = 0; });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) fire.addEventListener(ev, () => { firing = false; press(fire, false); });
  nitro.addEventListener('pointerdown', (e) => { e.preventDefault(); press(nitro, true); idle = 0; W && W.nitro(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) nitro.addEventListener(ev, () => press(nitro, false));
  addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'KeyF') firing = true; if (e.code === 'ShiftLeft' || e.code === 'KeyN') W && W.nitro(); const d = '1234567890-='.indexOf(e.key); if (d >= 0 && W) { W.setPlace(d); mark(); } if (e.key === 'q' && W) { W.setPlace(12); mark(); } });
  addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'KeyF') firing = false; });
  // ---- звук: iPhone разрешает только на touchend/click/pointerup
  const unlock = () => { SND.unlock(); document.body.classList.add('heard'); if (SND.paused) SND.pause(false); };
  for (const ev of ['touchend', 'click', 'pointerup', 'keydown']) addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => SND.pause(document.hidden, 'hidden'));
  // ---- меню ☰: весь текст здесь, на экране только значки
  const pan = $('#pan');
  $('#menu').addEventListener('click', () => { pan.classList.toggle('on'); if (pan.classList.contains('on')) drawMenu(); });
  function drawMenu() {
    pan.querySelector('.in').innerHTML = `<h2>Щупальца · сцены атак</h2>
<p>Машина едет по ночной дороге. Щупальце не видно, пока не ударит. Место, откуда оно лезет, ломается каждый раз по-новому.</p>
<p><b>Красное щупальце — враг.</b> Обвивает машину кольцами, поднимает, сминает и бросает. Чтобы вырваться, жмите огонь (6 попаданий) или нитро. Иногда оно выкидывает из дыры тварей.</p>
<p><b>Зелёное щупальце — друг.</b> Хватает тварь, сминает её как жестяную банку и швыряет комок в других тварей.</p>
<p>Значок с кубиком — как в игре: нападают только иногда и каждый раз из другого места. У станции зарядки не нападают.</p>
<h2>13 мест</h2>${PLACES.map((p, i) => `<div class="zr"><svg viewBox="0 0 24 24"><path d="${p.icon}"/></svg><div><b>${i + 1}. ${p.name}</b><span>${p.text}</span></div></div>`).join('')}
<h2>Кнопки</h2><div class="zr"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/></svg><div><span>Огонь. Держите — стреляет очередью.</span></div></div>
<div class="zr"><svg viewBox="0 0 24 24"><path d="M12 21c-4 0-6-2.6-6-5.6 0-4 3.6-5.2 3.6-9.4C12.5 7 14 9.5 14 11.5c1-.6 1.4-1.6 1.4-2.6 1.7 1.6 2.6 4 2.6 6.2 0 3.3-2 5.9-6 5.9z"/></svg><div><span>Нитро. Вырывает машину из колец, потом 5 секунд заряжается.</span></div></div>
<div class="ln"><button id="mute">${SND.muted ? 'Включить звук' : 'Выключить звук'}</button><button id="cls">Закрыть</button></div>
<p class="sm">Скил добавляет в игру около 70 КБ кода. Если в игре ещё нет банка низких звуков, к нему прибавится 94 КБ, если нет Кузницы эффектов — ещё 63 КБ.</p>`;
    $('#mute').onclick = () => { SND.mute(!SND.muted); drawMenu(); }; $('#cls').onclick = () => pan.classList.remove('on');
  }
  // ---- мир: при потере видеокарты новый canvas и рендерер за 0,3 с, без перезагрузки и без чёрного экрана
  let W = null, cv = null, rebuilding = false, lostFor = 0;
  const hooks = {
    onHud(h) { nitro.style.setProperty('--k', h.nitro); fire.style.setProperty('--k', h.hits); document.body.classList.toggle('held', h.held); if (h.held) idle += 1 / 60; },
    onRun() { mark(); },
  };
  function boot() {
    cv = document.createElement('canvas'); cv.className = 'gl'; document.body.prepend(cv);
    let r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch (e) { cv.remove(); setTimeout(boot, 800); return; }
    r.outputColorSpace = T.SRGBColorSpace;
    const my = cv; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lose(my); }, { once: true });
    W = createWorld(r, S, hooks); W.gl = r; mark();
  }
  function lose(old) {
    if (rebuilding) return; rebuilding = true; const ow = W; W = null; try { ow && ow.dispose(); } catch (e) {}
    setTimeout(() => { old.remove(); boot(); rebuilding = false; S.rebuilds++; }, 300);
  }
  setInterval(() => { if (W && W.gl && W.gl.getContext().isContextLost()) { if (++lostFor >= 2) { lostFor = 0; lose(cv); } } else lostFor = 0; }, 1000);
  addEventListener('resize', () => W && W.resize());
  { const m = HASH.match(/^s(\d+)([ea])(?:-(\w+))?$/); if (m) { S.place = +m[1] - 1; S.side = m[2] === 'a' ? 'ally' : 'enemy'; S.forceKind = m[3] || null; } }
  boot();
  // ---- кадр
  let last = performance.now(), slow = 0, frames = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    if (!W) return;
    if (firing) W.fire();
    try { W.frame(dt); frames++; } catch (e) { errors++; errList.push(String(e && e.message).slice(0, 120)); }
    if (dt > 1 / 38) { if ((slow += dt) > 3 && !W.lowQ) W.lowQuality(); } else slow = Math.max(0, slow - dt * .5);
    if (BOT) bot(dt);
  }
  requestAnimationFrame(loop);
  // ---- бот: проходит все 13 мест на обеих сторонах, стреляет или жмёт нитро, считает ошибки
  const bo = BOT ? $('#bot') : null; let bt = 0, bi = -1, bphase = 0, lossDone = false, nan = 0, done = 0;
  if (bo) bo.style.display = 'block';
  function bot(dt) {
    bt += dt;
    if (HASH === 'bot-loss' && !lossDone && bt > 3) { lossDone = true; const ext = W.gl.getContext().getExtension('WEBGL_lose_context'); ext && ext.loseContext(); }
    if (bi < 0 || bphase > 14 || (W.attack && W.attack.done && bphase > 4 && W.hero.mode === 'drive')) { if (bi >= 0) done++; bi++; bphase = 0; if (bi >= PLACES.length * 2) bi = 0; S.side = bi % 2 ? 'ally' : 'enemy'; W.setPlace(bi >> 1); }
    bphase += dt;
    if (W.attack && !W.attack.done && W.hero.mode === 'held') { if (bi % 4 === 0) W.fire(); else if (bi % 4 === 2 && bphase > 3) W.nitro(); }
    for (const p of W.tent.pts) if (!isFinite(p.x + p.y + p.z)) nan++;
    bo.textContent = `BOT ${done}/${PLACES.length * 2} · место ${(bi >> 1) + 1} ${S.side} · ошибок ${errors} · NaN ${nan} · пересборок ${S.rebuilds} · кадров ${frames}${errList.length ? ' · ' + errList[errList.length - 1] : ''}`;
  }
})();
