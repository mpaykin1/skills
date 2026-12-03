import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {checkChromiumTouchLock} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/diagnostics/chromium-touch-lock.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PW_MODULE||require.resolve('playwright-core',{paths:[new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/',import.meta.url).pathname]}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const fixture='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;overflow:hidden;touch-action:none}canvas{position:fixed;inset:0;width:100%;height:100%;background:#15252f}#stick,#hud{position:fixed;touch-action:none}#stick{left:24px;bottom:40px;width:100px;height:100px;background:#446}#hud{top:10px;right:10px;width:40px;height:40px;background:#646}</style><canvas></canvas><div id="stick"></div><div id="hud"></div>';
try{
  for(const viewport of [{width:412,height:915},{width:915,height:412}]){
    const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1});
    const page=await context.newPage();await page.setContent(fixture);
    const opts={page,canvas:'canvas',joystick:'#stick',fixed:['#hud']};
    const result=await checkChromiumTouchLock(opts);assert.equal(result.browserLockPass,true);assert(result.durationMs>=21000);console.log(JSON.stringify({viewport,...result}));
    await page.evaluate(()=>document.querySelector('#stick').addEventListener('touchmove',()=>document.querySelector('canvas').style.transform='translateX(4px)',{once:true}));
    await assert.rejects(checkChromiumTouchLock(opts),/canvas\/HUD geometry changed/);console.log('4px canvas shift rejected');
    await context.close();
  }
}finally{await browser.close();}
