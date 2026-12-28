const {chromium} = require('playwright');
const {createHash} = require('node:crypto');
const {writeFileSync, readFileSync, mkdirSync} = require('node:fs');
const {resolve} = require('node:path');
const contract = JSON.parse(readFileSync(resolve(__dirname, 'frozen-art-contract-r16.json')));
const files = process.env.SOL_QA_OUTPUT || resolve(__dirname, '../sol-verification');
mkdirSync(files, {recursive:true});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const browser = await chromium.launch({executablePath: '/usr/bin/chromium', args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const results = {};
  try {
    const jobs = [['hq','landscape',true],['hq','landscape',false],['compact','landscape',false],['hq','portrait',true],['hq','portrait',false],['compact','portrait',false]];
    for (const [mode, orientation, original] of jobs) {
      const label = [original ? 'original' : 'sol',mode,orientation].join('-');
      if (process.env.SOL_QA_MATCH && !new RegExp(process.env.SOL_QA_MATCH).test(label)) continue;
      const {viewport,position,angles,time} = contract.camera[orientation];
      const page = await browser.newPage({viewport:{width:viewport[0],height:viewport[1]}, hasTouch:orientation==='portrait'});
      await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
      const errors = [];
      const device = await page.evaluate(() => navigator.userAgent);
      const requests = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      page.on('request', request => { if (/^https?:/.test(request.url()) && !request.url().startsWith('http://localhost:3817/')) requests.push(request.url()); });
      try {
        const html = original ? `Drowned-City-Surface-Forge-${mode}.html` : `SOL-A02-${mode}.html`;
        const url = 'http://localhost:3817/' + html;
        await page.route(url, route => route.fulfill({path:resolve(__dirname, html),contentType:'text/html'}));
        await page.goto(url);
        await page.waitForFunction(() => window.testState?.previewReady || window.testState?.error || document.body.dataset.error, null, {timeout:120000,polling:250});
        console.log(label, 'preview ready');
        await page.waitForFunction(() => window.testState?.ready || window.testState?.error, null, {timeout:180000,polling:300});
        console.log(label, 'materials ready');
        const result = results[label] = {errors,requests,device,frames:{}};
        async function frame(name, t = time, p = position, a = angles) {
          const info = await page.evaluate(args => window.pose(...args), [t,p,a]);
          const encoded = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png').split(',')[1]);
          const bytes = Buffer.from(encoded,'base64');
          writeFileSync(resolve(files, label+'-'+name+'.png'),bytes);
          result.frames[name] = {sha256:sha(bytes), ...info};
          writeFileSync(resolve(files,'webgl.json'), JSON.stringify(results,null,2));
        }
        if (!original) await page.evaluate(() => window.solSource(false));
        await frame('off');
        if (!original) {
          await page.evaluate(() => window.solSource(true));
          await frame('on');
          result.probe = await page.evaluate(() => window.solProbe());
          if (mode === 'hq' && orientation === 'landscape') {
            result.collision = await page.evaluate(() => window.solCollisionAudit([1.15,1.60,2.05,2.50,2.95]));
          }
          await page.evaluate(() => window.solRust(false));
          await frame('without-rust');
          await page.evaluate(() => window.solRust(true));
          await frame('reon');
          if (process.env.SOL_QA_HERO_ONLY) continue;
          await frame('phase-2', time + 1.8);
          const mount = result.probe.zones.flatMap(z => z.mounts || [])[3];
          if (mount) await frame('branch',time,[mount.point[0]+1.6,mount.point[1]-.8,mount.point[2]+.4],[-1.29,.04]);
          if (orientation === 'landscape') {
            await frame('pier', time, [-1.6,.88,4.8],[-1.22,-.17]);
            await frame('kiosk', time, [-1.35,.84,1.5],[-1.33,-.24]);
          }
        }
        console.log(label, JSON.stringify({errors,requests,frames:result.frames}));
      } catch (error) {
        console.error(label, error.message, errors);
        results[label] = {...results[label], errors,requests,failure:error.message,
          state:await page.evaluate(() => ({error:window.testState?.error,body:document.body?.dataset.error})).catch(() => null)};
      } finally {
        await page.close();
        writeFileSync(resolve(files,'webgl.json'), JSON.stringify(results,null,2));
      }
    }
  } finally { await browser.close(); }
  for (const [label, result] of Object.entries(results)) {
    if (result.failure || result.errors.length || result.requests.length) process.exitCode = 1;
    if (!label.startsWith('sol-') || !result.frames) continue;
    const {off,on,reon} = result.frames;
    const baseline = results[label.replace('sol-', 'original-')]?.frames.off;
    if ((baseline && off?.sha256 !== baseline.sha256) || on?.sha256 !== reon?.sha256 ||
        result.collision?.phases.some(phase => phase.otherSolidCrossings > 0)) process.exitCode = 1;
  }
})().catch(error => {console.error(error);process.exitCode=1;});
