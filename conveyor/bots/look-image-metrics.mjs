import {isDeepStrictEqual} from 'node:util';
import {glyphMetrics, pairedRGBDistance} from './look-metrics.mjs';

// Offline screenshot analysis. No measurement code is added to game builds.
export async function measureCaptureImages({browser, capture, atlas, grid, regions}) {
  if (capture?.status !== 'CAPTURED' || !capture.original?.state ||
      !isDeepStrictEqual(capture.original.state, capture.ascii?.state)) {
    throw Error('A matched captured scene is required');
  }
  const inputs = ['original', 'ascii'].map(mode => {
    const bytes = capture[mode].png;
    if (!(bytes instanceof Uint8Array) || bytes.length < 8 ||
        !Buffer.from(bytes.subarray(0, 8)).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
      throw Error('Expected captured PNG bytes');
    }
    return 'data:image/png;base64,' + Buffer.from(bytes).toString('base64');
  });
  const context = await browser.newContext({serviceWorkers: 'block'});
  try {
    await context.route('**/*', route => route.abort());
    const page = await context.newPage();
    const decoded = await page.evaluate(async urls => {
      const frames = [];
      for (const url of urls) {
        const image = new Image(); image.src = url; await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        frames.push({width: canvas.width, height: canvas.height,
          data: Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data)});
      }
      return frames;
    }, inputs);
    const [original, ascii] = decoded.map(frame => ({...frame, data: Uint8Array.from(frame.data)}));
    if (original.width !== ascii.width || original.height !== ascii.height) {
      throw Error('Original and ASCII PNG dimensions differ');
    }
    return {glyphs: glyphMetrics(ascii, atlas, grid),
      colorDistance: pairedRGBDistance(original, ascii, regions).mean};
  } finally {
    await context.close();
  }
}
