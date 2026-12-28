const {chromium} = require('playwright');
const {createHash} = require('node:crypto');
const {readFileSync,writeFileSync,mkdirSync} = require('node:fs');
const {resolve} = require('node:path');
const contract = JSON.parse(readFileSync(resolve(__dirname,'frozen-art-contract-r16.json')));
const output = process.env.SOL_QA_OUTPUT || resolve(__dirname,'../sol-mode-verification');
mkdirSync(output,{recursive:true});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

(async () => {
  const browser = await chromium.launch({executablePath:'/usr/bin/chromium',
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const report = {};
  const persist = () => writeFileSync(resolve(output,'mode.json'),JSON.stringify(report,null,2));
  try {
    for (const [mode,orientation] of [['hq','landscape'],['compact','landscape'],['hq','portrait'],['compact','portrait']]) {
      const label = mode+'-'+orientation;
      if (process.env.SOL_QA_MATCH && !new RegExp(process.env.SOL_QA_MATCH).test(label)) continue;
      const {viewport,position,angles,time=contract.camera.landscape.time} = contract.camera[orientation];
      const page = await browser.newPage({viewport:{width:viewport[0],height:viewport[1]},hasTouch:true});
      const file = resolve(__dirname,(process.env.SOL_QA_WATER ? 'SOL-A02-Water-' : 'SOL-A02-')+mode+'.html');
      const entry = report[label] = {sha256:sha(readFileSync(file)),frames:{},errors:[],network:[]};
      const url = 'http://localhost:3820/'+label;
      page.on('pageerror',error => entry.errors.push(error.message));
      page.on('console',message => {if (message.type() === 'error') entry.errors.push(message.text());});
      page.on('request',request => {if (/^https?:/.test(request.url()) && request.url() !== url) entry.network.push(request.url());});
      await page.addInitScript(() => {window.requestAnimationFrame = () => 0;});
      await page.route(url,route => route.fulfill({path:file,contentType:'text/html'}));
      try {
        await page.goto(url);
        await page.waitForFunction(() => window.testState?.ready || window.testState?.error,null,{timeout:180000,polling:250});
        const error = await page.evaluate(() => window.testState.error);
        if (error) throw Error(error);
        entry.sources = await page.evaluate(() => ({windows:window.cityWindowProbe(),contacts:window.assetContactProbe()}));
        const pose = (p=position,a=angles) => page.evaluate(args => window.pose(...args),[time,p,a]);
        async function shot(name, details) {
          const encoded = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png').split(',')[1]);
          const bytes = Buffer.from(encoded,'base64');
          writeFileSync(resolve(output,label+'-'+name+'.png'),bytes);
          entry.frames[name] = {sha256:sha(bytes),details};
          persist();
          return entry.frames[name].sha256;
        }
        async function inspectKiosk() {
          const selected = await page.evaluate(() => window.pickPropTest('flooded ticket kiosk'));
          if (!selected) throw Error('Kiosk absent from inspect');
          const dist = await page.evaluate(() => window.cameraState().dist);
          for (const [i,[a,e]] of [[0,0],[Math.PI/2,0],[Math.PI,0],[-Math.PI/2,0],[0,1.2],[0,-1.2]].entries()) {
            await page.evaluate(args => window.inspectPose(...args),[a,e,dist]);
            await shot('kiosk-side-'+i);
          }
        }
        if (process.env.SOL_QA_SIDES_ONLY) {
          await inspectKiosk();
          continue;
        }
        const start = await shot('hero',await pose());
        if (orientation === 'landscape') {
          await shot('near',await pose([.2,1.2,4.5],[.08,-.46]));
          await shot('water-close',await pose([.10,1.13,2.55],[.02,-.70]));
          await shot('perspective',await pose([-.82,1.66,6.33],[.21,.30]));
          await inspectKiosk();
        }
        if (orientation === 'portrait' && mode === 'compact') {
          const before = await page.evaluate(() => window.cameraState());
          const tap = await page.evaluate(() => {
            for (let y=20;y<innerHeight-15;y+=13) for (let x=15;x<innerWidth-15;x+=13) {
              const name = window.probeTap(x,y);
              if (name?.startsWith('flooded ticket kiosk')) return {x,y,name};
            }
            return null;
          });
          if (!tap) throw Error('No reachable kiosk touch at frozen portrait pose');
          await page.touchscreen.tap(tap.x,tap.y);
          const picked = await page.evaluate(() => window.cameraState());
          await page.evaluate(() => window.inspectNeutral(.4));
          const face = await shot('touch-picked',picked);
          const cdp = await page.context().newCDPSession(page);
          const touch = (type,points) => cdp.send('Input.dispatchTouchEvent',{
            type,touchPoints:points.map(([id,x,y]) => ({id,x,y}))
          });
          await touch('touchStart',[[1,195,422]]);
          await touch('touchMove',[[1,248,445]]);
          await touch('touchEnd',[]);
          await page.evaluate(() => window.inspectNeutral(.4));
          const orbit = await shot('touch-orbit',await page.evaluate(() => window.cameraState()));
          await touch('touchStart',[[1,167,422],[2,223,422]]);
          await touch('touchMove',[[1,153,422],[2,237,422]]);
          await touch('touchMove',[[1,127,422],[2,263,422]]);
          await touch('touchEnd',[]);
          const zoomed = await page.evaluate(() => window.cameraState());
          await page.evaluate(() => window.inspectNeutral(.4));
          await shot('touch-zoom',zoomed);
          if (zoomed.inspect) await page.touchscreen.tap(195,422);
          const returned = await page.evaluate(() => ({camera:window.cameraState(),time:window.waterProbe().time}));
          await page.evaluate(() => window.restoreInspectLights());
          entry.touch = {picked,zoomed,orbitChanged:face !== orbit,returnPose:JSON.stringify(returned.camera)===JSON.stringify(before),
            returnTime:returned.time===time};
        }
        entry.heroRestored = start === await shot('restored',await pose());
      } catch (error) {
        entry.errors.push(error.message);
      } finally {
        persist();
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  const summary = Object.fromEntries(Object.entries(report).map(([label,r])=>[label,{
    frames:Object.keys(r.frames).length,errors:r.errors,network:r.network,heroRestored:r.heroRestored,touch:r.touch
  }]));
  console.log(JSON.stringify(summary));
  if (Object.values(report).some(r=>r.errors.length || r.network.length || (!process.env.SOL_QA_SIDES_ONLY && !r.heroRestored) ||
      (r.touch && (!r.touch.returnPose || !r.touch.returnTime || !r.touch.orbitChanged || r.touch.zoomed.dist >= r.touch.picked.dist)))) process.exitCode=1;
})().catch(error => {console.error(error);process.exitCode=1;});
