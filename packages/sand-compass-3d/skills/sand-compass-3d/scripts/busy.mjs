import {launch} from './browser.mjs';
const b=await launch();
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{for(const n of ['t','P','g','W','H','S','T','a','b','c','e','n','x','y','R','G','B','M4','FX','COL'])try{Object.defineProperty(window,n,{value:0,writable:false,enumerable:true,configurable:false})}catch{}});
await p.goto('file://'+process.argv[2]+'?qa');await p.waitForTimeout(2500);
// дважды отбираем видеокарту без восстановления
for(let k=0;k<2;k++){await p.evaluate(()=>QA.lose());await p.waitForTimeout(3200);const ok=await p.evaluate(()=>QA.R.ok&&!QA.R.gl.isContextLost());console.log('lose',k+1,'restored:',ok)}
// касание: джойстик + кнопки
await p.touchscreen.tap(700,330);await p.mouse.move(100,250);await p.waitForTimeout(500);
const px=await p.evaluate(()=>{const g=QA.R.gl;const d=new Uint8Array(4);g.readPixels(g.drawingBufferWidth/2|0,g.drawingBufferHeight/2|0,1,1,g.RGBA,g.UNSIGNED_BYTE,d);return [...d]});
await p.screenshot({path:(process.env.OUT||'/tmp/bot')+'/busy.png'});
console.log('center pixel',px,'errors:',errs.length?errs:'0',' __err',await p.evaluate(()=>window.__err||0));await b.close();
