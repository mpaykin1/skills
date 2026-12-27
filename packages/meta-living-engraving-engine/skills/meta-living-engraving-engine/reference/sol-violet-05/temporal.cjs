'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:160,height:110},offline:true});
    const url='http://127.0.0.1:4411/';
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
    await page.route(url+'**',r=>r.fulfill({path:path.join(__dirname,'Violet-Forest-Compact.html'),contentType:'text/html'}));
    await page.goto(url+'?probe');
    await page.waitForFunction(()=>window.violetForest?.frames>0,{},{timeout:90000});
    const data=await page.evaluate(()=>{
      const api=violetForest;
      const gl=api.renderer.getContext();
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const pixels=new Uint8Array(w*h*4);
      let last=null,minChanged=w*h,maxChanged=0;
      const start=performance.now(),before=api.frames;
      api.look([.35,3.35,6.4],[.05,7.05,1]);
      const images=[];
      for(let i=0;i<120;i++){
        api.draw(i/24);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(last){
          let changed=0;
          for(let j=0;j<pixels.length;j+=4){
            if(pixels[j]!==last[j]||pixels[j+1]!==last[j+1]||pixels[j+2]!==last[j+2])changed++;
          }
          minChanged=Math.min(minChanged,changed);
          maxChanged=Math.max(maxChanged,changed);
        }
        if(i%30===0)images.push(api.renderer.domElement.toDataURL('image/png').split(',')[1]);
        last=pixels.slice();
      }
      const motion=api.foliage.geometry.attributes.flow.array;
      const leafPhases=new Set();
      for(let i=1;i<motion.length;i+=3)leafPhases.add(motion[i]);
      return {images,frames:api.frames-before,width:w,height:h,fpsOfTimeline:24,minChanged,maxChanged,
        leafPhases:leafPhases.size,elapsedMs:performance.now()-start};
    });
    const {images,...report}=data;
    assert.equal(report.frames,120);
    assert.ok(report.minChanged>0&&report.leafPhases>100);
    assert.deepEqual(errors,[]);
    images.forEach((image,i)=>fs.writeFileSync(path.join(__dirname,'evidence','wind-'+i*30+'.png'),Buffer.from(image,'base64')));
    fs.writeFileSync(path.join(__dirname,'evidence','temporal.json'),JSON.stringify(report,null,2)+'\n');
    console.log(report);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
