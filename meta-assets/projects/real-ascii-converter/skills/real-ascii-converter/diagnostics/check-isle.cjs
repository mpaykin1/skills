const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { chromium } = require('playwright-core');

async function colorFraction(page) {
  return page.evaluate(() => new Promise(resolve => { window.sampleGameFrame = resolve; }));
}

async function testTouch(page, width, height) {
  await page.getByRole('button', { name: 'Пропустить заставку' }).tap({ timeout: 90000 });
  await page.getByRole('button', { name: 'Меню', exact: true }).waitFor({ timeout: 90000 });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  });
  const x = Math.round(width * 0.23), y = Math.round(height * 0.58);
  const start = await page.evaluate(() => window.__isle.player.pos.toArray());
  await touch('touchStart', x, y);
  await touch('touchMove', x, y - 65);
  try {
    await page.waitForFunction(([x, , z]) => {
      const pos = window.__isle.player.pos;
      return Math.hypot(pos.x - x, pos.z - z) > 0.2;
    }, start, { timeout: 30000 });
  } finally {
    await touch('touchEnd');
  }
  const jump = page.getByRole('button', { name: 'Прыжок', exact: true });
  await jump.waitFor();
  const target = await jump.boundingBox();
  await touch('touchStart', target.x + target.width / 2, target.y + target.height / 2);
  try {
    await page.waitForFunction(() => window.__isle.player.jumpHeld, null, { timeout: 30000 });
  } finally {
    await touch('touchEnd');
    await cdp.detach();
  }
}

async function testViewport(browser, address, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const errors = [];
  const external = [];
  try {
    await page.route(/^https?:/, route => {
      const url = route.request().url();
      if (url.startsWith(address + '/')) return route.continue();
      external.push(url);
      return route.abort();
    });
    page.on('pageerror', error => errors.push(error.stack));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.addInitScript(() => {
      const requestFrame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = callback => requestFrame(time => {
        callback(time);
        const resolve = window.sampleGameFrame;
        const gl = window.gameGL;
        if (!resolve || !gl) return;
        window.sampleGameFrame = null;
        const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
        gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let colored = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) -
              Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 2) colored++;
        }
        resolve(colored / (pixels.length / 4));
      });
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        const context = getContext.call(this, type, ...args);
        if (/^webgl/.test(type) && context && this.id === 'c') {
          window.gameGL = context;
          window.shaderLinks = { ok: 0, errors: [] };
          const link = context.linkProgram.bind(context);
          context.linkProgram = program => {
            link(program);
            if (context.getProgramParameter(program, context.LINK_STATUS)) window.shaderLinks.ok++;
            else window.shaderLinks.errors.push(context.getProgramInfoLog(program));
          };
        }
        return context;
      };
    });
    await page.goto(address + '/demo.html', { timeout: 90000 });
    await page.locator('#btnStart').tap({ timeout: 90000 });
    const toggle = page.getByRole('button', { name: 'Графика ASCII' });
    await testTouch(page, width, height);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    const mono = page.getByRole('button', { name: 'Чёрно-белая графика' });
    assert.equal(await mono.getAttribute('aria-pressed'), 'false', 'Color ASCII must be default');
    const colorAscii = await colorFraction(page);
    assert.ok(colorAscii > 0.02, 'Default ASCII lacks color: ' + colorAscii);
    await page.keyboard.press('g');
    assert.equal(await mono.getAttribute('aria-pressed'), 'true');
    const ascii = await colorFraction(page);
    await mono.tap({ timeout: 90000 });
    assert.equal(await mono.getAttribute('aria-pressed'), 'false');
    assert.ok(await colorFraction(page) > 0.02, 'ASCII color did not restore');
    await mono.tap({ timeout: 90000 });
    assert.equal(await mono.getAttribute('aria-pressed'), 'true');
    await toggle.tap({ timeout: 90000 });
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    const original = await colorFraction(page);
    await page.keyboard.press('x');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    assert.equal(await mono.getAttribute('aria-pressed'), 'true');
    const { renderer, links, glError } = await page.evaluate(() => {
      const gl = window.gameGL;
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      return { renderer: gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        links: window.shaderLinks, glError: gl.getError() };
    });
    assert.match(renderer, /SwiftShader/);
    assert.equal(glError, 0);
    assert.ok(links.ok > 0);
    assert.deepEqual(links.errors, []);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    assert.ok(ascii < 0.001, 'Monochrome ASCII canvas contains colored pixels: ' + ascii);
    assert.ok(original > 0.02, 'Original canvas did not restore color: ' + original);
    console.log(JSON.stringify({ width, height, renderer, links, ascii, colorAscii, original, touch: 'joystick and jump' }));
  } finally {
    await page.close();
  }
}

async function main() {
  const html = readFileSync(process.argv[2] ?? 'demo.html');
  const server = createServer((_request, response) =>
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html));
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  try {
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
      const address = 'http://127.0.0.1:' + server.address().port;
      for (const [width, height] of [[844, 390], [390, 844]]) {
        await testViewport(browser, address, width, height);
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
