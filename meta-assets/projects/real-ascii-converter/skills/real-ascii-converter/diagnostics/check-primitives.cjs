const assert = require('node:assert/strict');
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { chromium } = require('playwright-core');

const [input = 'demo.html', output = 'primitive-audit'] = process.argv.slice(2);
const html = readFileSync(input);
mkdirSync(output, { recursive: true });

async function audit(page, screen) {
  const result = await page.evaluate(screen => {
    const onScreen = element => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 &&
        rect.left < innerWidth && rect.top < innerHeight && style.visibility === 'visible' &&
        Number(style.opacity) > 0 && !element.closest('[hidden]');
    };
    const artwork = element => [element, ...element.querySelectorAll('*')].some(node => {
      if (!onScreen(node)) return false;
      if (node.matches('svg, img')) return true;
      return [null, '::before', '::after'].some(pseudo =>
        getComputedStyle(node, pseudo).backgroundImage.includes('url('));
    });
    const noArt = [...document.querySelectorAll('button, .wmeter, .hpbar, .bossbar, [role="progressbar"]')]
      .filter(element => onScreen(element) && !artwork(element))
      .map(element => element.getAttribute('aria-label') || element.id || element.textContent.trim() || element.className);

    const shapes = [];
    const game = window.__isle;
    game.scene.traverseVisible(object => {
      if (!object.isMesh || object.isInstancedMesh) return;
      const shape = object.geometry?.type;
      const material = object.material;
      if (!['BoxGeometry', 'PlaneGeometry', 'SphereGeometry'].includes(shape) ||
          !material?.color?.isColor || material.transparent || material.map ||
          material.vertexColors || material.isShaderMaterial || material.side === 1) return;
      const point = object.position.clone().setFromMatrixPosition(object.matrixWorld).project(game.camera);
      if (Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1) {
        shapes.push({ name: object.name, shape, color: material.color.getHexString() });
      }
    });

    const map = screen === 'map' ? window.__raMapIcons?.() : null;
    return { screen, noArt, shapes, map: map ? {
      expanded: map.expanded,
      marks: map.marks.length,
      invalid: map.marks.filter(mark => !mark.shape?.pixels || mark.shape.rectangle),
    } : null };
  }, screen);
  await page.screenshot({ path: join(output, screen + '.png'), timeout: 90000 });
  return result;
}

async function main() {
  const server = createServer((_req, res) =>
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html));
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:' + server.address().port, { timeout: 90000 });
    const start = page.locator('#btnStart');
    await start.waitFor({ timeout: 90000 });
    const results = [await audit(page, 'start')];
    await start.tap({ timeout: 90000 });
    await page.getByRole('button', { name: 'Пропустить заставку' }).tap({ timeout: 90000 });
    const menu = page.getByRole('button', { name: 'Меню', exact: true });
    await menu.waitFor({ timeout: 90000 });
    results.push(await audit(page, 'play'));

    await page.evaluate(() => {
      const game = window.__isle;
      const enemy = game.foeNear('shade', -2, 2, true);
      if (!enemy) throw Error('Could not start combat audit');
      game.combat.combo = 1;
      game.combat.comboT = 2;
      game.hitFoe(enemy, 1);
      window.primitiveAuditEnemy = enemy;
    });
    await page.waitForFunction(() => document.querySelector('#wAmmo').textContent.includes('2/3'), null, { timeout: 90000 });
    results.push(await audit(page, 'combat'));
    await page.evaluate(() => {
      const enemy = window.primitiveAuditEnemy;
      window.__isle.hitFoe(enemy, Math.ceil(enemy.hp) + 1);
    });
    const map = page.getByRole('button', { name: 'Карта', exact: true });
    await map.tap({ timeout: 90000 });
    results.push(await audit(page, 'map'));
    await map.tap({ timeout: 90000 });
    await menu.tap({ timeout: 90000 });
    await page.locator('#scrPause').waitFor({ timeout: 90000 });
    results.push(await audit(page, 'menu'));

    writeFileSync(join(output, 'audit.json'), JSON.stringify({ results, errors }, null, 2) + '\n');
    assert.deepEqual(errors, []);
    assert.ok(results.some(result => result.map?.expanded && result.map.marks > 0), 'Expanded map was not audited');
    const unresolved = results.filter(result => result.noArt.length || result.shapes.length || result.map?.invalid.length);
    assert.deepEqual(unresolved, [], 'Review the primitive candidates in audit.json');
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
