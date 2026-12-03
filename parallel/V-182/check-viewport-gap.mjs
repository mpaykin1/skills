import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {checkChromiumTouchLock} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/diagnostics/chromium-touch-lock.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PW_MODULE||require.resolve('playwright-core',{paths:[new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/',import.meta.url).pathname]}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const fixture=extra=>'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;overflow:hidden;touch-action:none;background:white}canvas{position:fixed;inset:0;width:100%;height:100%;background:#15252f}#stick,#hud{position:fixed;touch-action:none}#stick{left:24px;bottom:40px;width:100px;height:100px;background:#446}#hud{top:10px;right:10px;width:40px;height:40px;background:#646}'+extra+'</style><canvas></canvas><div id="stick"></div><div id="hud"></div>';
try {
 for (const viewport of [{width:412,height:915},{width:915,height:412}]) {
  const ctx=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const page=await ctx.newPage();
  const opts={page,canvas:'canvas',joystick:'#stick',fixed:['#hud']};
  try {
   await page.setContent(fixture('canvas{inset:12px 0 0 0;height:calc(100% - 12px)}'));
   assert.equal(await page.locator('canvas').evaluate(n=>n.getBoundingClientRect().top),12);
   await assert.rejects(checkChromiumTouchLock(opts),/Canvas does not match visual viewport/);
   await page.setContent(fixture(''));
   const r=await checkChromiumTouchLock(opts);
   assert.equal(r.browserLockPass,true);assert(r.durationMs>=21000);
   console.log(JSON.stringify({viewport,...r,initialGapRejected:true}));
   await page.evaluate(()=>document.querySelector('#stick').addEventListener('touchmove',()=>document.querySelector('canvas').style.transform='translateX(4px)',{once:true}));
   await assert.rejects(checkChromiumTouchLock(opts),/canvas\/HUD geometry changed/);
   console.log('4px live shift rejected');
  } finally {await ctx.close();}
 }
} finally {await browser.close();}
