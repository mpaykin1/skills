// Адаптер «Кузницы Кригера» для models.mjs (скилл game-repair-boost): обходит все 9 зон, вызывает тварей всех видов, рвёт их на части
// и каждые полсекунды спрашивает игру, насколько глубоко тело, кусок или часть ушли за стену, потолок или пол (KForge.pen).
export default {
  async start(page) { await page.waitForFunction(() => window.KForge && KForge.go, null, { timeout: 60000 }); await page.evaluate(() => KForge.god(true)); },
  async play(page, secs, sample) { const per = Math.max(5, secs / 9);
    for (let z = 0; z < 9; z++) { await page.evaluate(z => { KForge.go(z, 777); KForge.god(true); KForge.auto(true); }, z); await page.waitForTimeout(1200);
      await page.evaluate(() => { try { for (const mv of ['fly', 'wall', 'hop', 'dark']) KForge.spawn9({ mv, ds: 5 + Math.random() * 5, go: 1 }); } catch (e) {} });
      const end = Date.now() + per * 1000; let k = 0; while (Date.now() < end) { await page.waitForTimeout(500); await sample(); if (++k % 4 === 0) await page.evaluate(() => { try { KForge.hit9(2, 40); } catch (e) {} }); } } },
  probe: page => page.evaluate(() => KForge.pen())
};
