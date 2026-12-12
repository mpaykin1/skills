import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {measureCaptureImages} from './look-image-metrics.mjs';

const requireTool = createRequire(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/package.json', import.meta.url));
const {chromium} = requireTool('playwright-core');

test('captured PNG bytes feed measured glyph and paired-color metrics', async context => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  context.after(() => browser.close());
  const page = await browser.newPage();
  const mask = [0,1,0,1,1,1,0,1,0];
  const png = async (blank, width = 3) => Buffer.from(await page.evaluate(({mask, blank, width}) => {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = 3;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = 'black'; ctx.fillRect(0, 0, width, 3);
    if (!blank) {
      ctx.fillStyle = 'white';
      mask.forEach((value, index) => { if (value) ctx.fillRect(index % 3, Math.floor(index / 3), 1, 1); });
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, {mask, blank, width}), 'base64');
  const image = await png(false), state = {camera: [0, 0, 0]};
  const capture = {status: 'CAPTURED', original: {png: image, state}, ascii: {png: image, state}};
  const args = {browser, capture, atlas: {width: 3, height: 3, glyphs: [{symbol: '+', mask}]},
    grid: {x: 0, y: 0, columns: 1, rows: 1}, regions: [{original: {x: 0,y: 0,width: 3,height: 3}, ascii: {x: 0,y: 0,width: 3,height: 3}}]};
  const measured = await measureCaptureImages(args);
  assert.equal(measured.glyphs.matched, 1);
  assert.equal(measured.glyphs.meanInkPaperContrast, 21);
  assert.equal(measured.colorDistance, 0);
  capture.ascii.png = await png(true);
  const blank = await measureCaptureImages(args);
  assert.equal(blank.glyphs.matched, 0);
  assert.equal(blank.glyphs.meanInkPaperContrast, null);
  assert.ok(blank.colorDistance > 0);
  capture.ascii.png = await png(false, 4);
  await assert.rejects(measureCaptureImages(args), /dimensions differ/);
});
