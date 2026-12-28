const {chromium} = require('playwright');
const {createHash} = require('node:crypto');
const {mkdirSync,readFileSync,writeFileSync} = require('node:fs');
const {resolve} = require('node:path');

const html = resolve(__dirname,'SOL-A02-hq.html');
const output = process.env.SOL_QA_OUTPUT || resolve(__dirname,'../sol-detail-verification');
mkdirSync(output,{recursive:true});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const report = {buildSha256:sha(readFileSync(html)),errors:[],requests:[],frames:{},motion:{}};

(async () => {
  const browser = await chromium.launch({executablePath:'/usr/bin/chromium',
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:844,height:490}});
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    const url = 'http://localhost:3819/sol-detail';
    page.on('request', request => {if (/^https?:/.test(request.url()) && request.url() !== url) report.requests.push(request.url());});
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('console', message => {if (message.type() === 'error') report.errors.push(message.text());});
    await page.route(url, route => route.fulfill({path:html,contentType:'text/html'}));
    await page.goto(url);
    await page.waitForFunction(() => window.testState?.ready || window.testState?.error, null,{timeout:180000,polling:250});
    const error = await page.evaluate(() => window.testState.error);
    if (error) throw Error(error);
    report.probe = await page.evaluate(() => window.solProbe());
    const names = await page.evaluate(() => window.solDetailNames());

    async function capture(label, name, time = 1.15, options = {}) {
      const {image,...info} = await page.evaluate(args => window.solDetailFrame(...args),[name,time,options]);
      const bytes = Buffer.from(image,'base64');
      writeFileSync(resolve(output,label+'.png'),bytes);
      report.frames[label] = {...info,time,sha256:sha(bytes)};
    }
    for (const name of names.filter(name => name !== 'wind' && !/^runoff-[0-9]+$/.test(name))) {
      await page.evaluate(() => window.solSource(false));
      await capture(name+'-r16',name);
      await page.evaluate(() => window.solSource(true));
      await capture(name+'-sol',name);
    }
    for (const factor of ['moisture','recess','shade','age','accepted']) {
      for (const name of ['growth','dry','fresh','open'].filter(name => names.includes(name))) {
        await capture(name+'-'+factor,name,1.15,{factor});
      }
    }
    for (const [control,name] of [['rust','runoff'],['water','wood'],['water','stone'],['soil','soil']]) {
      await page.evaluate(control => window.solContactSource(control,false),control);
      await capture(name+'-without-'+control,name);
      await page.evaluate(control => window.solContactSource(control,true),control);
      await capture(name+'-restored-'+control,name);
    }
    for (const name of names.filter(name => /^runoff-[0-9]+$/.test(name))) {
      await capture(name+'-on',name,1.15,{receiverOnly:true});
      await page.evaluate(() => window.solContactSource('rust',false));
      await capture(name+'-off',name,1.15,{receiverOnly:true});
      await page.evaluate(() => window.solContactSource('rust',true));
    }
    for (let side = 0; side < 6; side++) await capture('runoff-side-'+side,'runoff',1.15,{orbit:side * Math.PI / 3});
    const count = 36;
    const fps = 24;
    for (let i = 0; i < count; i++) {
      const name = 'wind-'+String(i).padStart(2,'0');
      await capture(name,'wind',1.15+i/fps,{organicsOnly:true});
      report.motion[name] = report.frames[name].sha256;
    }
    report.motionFps = fps;
    report.collision = await page.evaluate(() => window.solCollisionAudit(
      [0,.55,1.15,1.375,1.6,1.825,2.05,2.275,2.5,2.725,2.95,3.6,4.5,5.4]));
  } catch (error) {
    report.errors.push(error.message);
  } finally {
    writeFileSync(resolve(output,'detail.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
  console.log(JSON.stringify({frames:Object.keys(report.frames).length,errors:report.errors,requests:report.requests,
    collision:report.collision?.phases.map(phase => [phase.time,phase.otherSolidCrossings,phase.distinctOrganicCrossings])}));
  if (report.errors.length || report.requests.length || !report.collision ||
      report.collision.phases.some(phase => phase.otherSolidCrossings || phase.distinctOrganicCrossings)) process.exitCode = 1;
})().catch(error => {console.error(error);process.exitCode = 1;});
