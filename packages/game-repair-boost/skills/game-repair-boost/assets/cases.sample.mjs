// Образец файла случаев. Скопировать рядом с игрой как игра.cases.mjs и заменить тела. id не менять и случаи не удалять: по ним помнится история.
// Писать словами игрока: что он делает и что ОБЯЗАН увидеть. Цель искать по смыслу (кнопка, враг, метка), а не по точке экрана: кнопка переедет, случай останется.
// Рядом со случаем — query/device, которые сразу ставят игру в нужное место; не дошли до места → BLOCKED, а не «прошло».
export default [
  { id: 'controls-before-need', title: 'Управление показано до того, как понадобилось', from: 'QAping Lens, Veil Terraces, 29.12.2026', device: { viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false },
    async run(page, { reach, expect }) {
      await reach('игра началась', async () => { await page.getByText(/^(играть|play)$/i).first().click({ timeout: 300 }).catch(() => {}); return page.evaluate(() => window.GAME?.playing === true); });
      await expect('клавиши или жест прыжка видны на экране без меню', null, () => page.evaluate(() => [...document.querySelectorAll('[data-hint]')].some(e => e.checkVisibility({ opacityProperty: true }))), 3000);
    } },
  { id: 'respawn-safe', title: 'После падения можно стоять 6 секунд и не упасть снова', from: 'QAping Lens, Veil Terraces, 29.12.2026: пустота проехала по точке возрождения',
    async run(page, { reach, expect }) {
      await reach('игра началась', () => page.evaluate(() => { window.GAME?.start?.(); return window.GAME?.playing === true; }));
      await reach('герой упал и появился снова', () => page.evaluate(() => { const g = window.GAME; if (!g.__d) { g.__d = g.deaths + 1; g.kill(); } return g.deaths >= g.__d && g.alive === true; }));
      await expect('герой жив после 6 секунд без движения', () => page.waitForTimeout(6000), () => page.evaluate(() => window.GAME.alive === true && window.GAME.deaths === window.GAME.__d || 'падений: ' + window.GAME.deaths), 500);
    } },
  { id: 'respawn-walk', title: 'Упал и продолжает держать «вперёд» — не падает по кругу', from: 'Veil Terraces, 29.12.2026: герой появлялся на самом краю дыры и падал каждые 1,5 секунды', clock: true,
    async run(page, { reach, expect, pass }) { // стоять на месте мало: живой игрок клавишу не отпускает. Круг начинается не всегда с первого падения, поэтому идти долго
      const hold = d => page.evaluate(d => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: 'w', code: 'KeyW', bubbles: true })), d);
      await reach('игра началась', () => page.evaluate(() => { window.GAME?.start?.(); return window.GAME?.playing === true; })); await hold(true);
      await reach('герой упал и появился снова', () => page.evaluate(() => { const g = window.GAME; if (!g.__d) { g.__d = g.deaths + 1; g.kill(); } return g.deaths >= g.__d && g.alive === true; }));
      await expect('за 20 секунд с зажатой клавишей не больше двух новых падений', () => pass(20000), () => page.evaluate(() => { const n = window.GAME.deaths - window.GAME.__d; return n <= 2 || 'новых падений: ' + n; }), 300);
    } },
];
