'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base='http://127.0.0.1:4413/';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:420,height:650},offline:true});
    await page.route(base+'**',r=>r.fulfill({path:path.join(__dirname,'Violet-Forest-Compact.html'),contentType:'text/html'}));
    await page.goto(base+'?probe');
    await page.waitForFunction(()=>window.violetForest?.frames>0,{},{timeout:90000});
    const results=[];
    for(const [width,height] of [[420,650],[650,420]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(aspect=>Math.abs(violetForest.camera.aspect-aspect)<1e-6,width/height);
      await page.evaluate(()=>{violetForest.look([1.8,2.45,13],[0,4.1,-.4]);violetForest.draw(2.125);});
      const sample=await page.evaluate(()=>{
        const f=violetForest,r=new THREE.Raycaster(),canvas=f.renderer.domElement;
        const hit=new THREE.Vector2();
        for(let i=1;i<8;i++) for(let j=1;j<8;j++){
          hit.set(i/4-1,j/4-1);
          const x=Math.floor((hit.x+1)*canvas.clientWidth/2),y=Math.floor((1-hit.y)*canvas.clientHeight/2);
          hit.set(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2);
          r.setFromCamera(hit,f.camera);
          const solid=r.intersectObjects(f.world.grove.map(t=>t.mesh),false)[0];
          if(!solid||solid.distance<5)continue;
          const closest=r.intersectObjects(f.selectable,false)[0];
          return {x,y,
            point:closest.point.toArray(),before:closest.distance};
        }
        throw Error('No visible tree available for focus');
      });
      await page.mouse.dblclick(sample.x,sample.y);
      const distance=await page.evaluate(point=>violetForest.camera.position.distanceTo(new THREE.Vector3(...point)),sample.point);
      assert.ok(distance<=3.001);
      await page.evaluate(()=>violetForest.draw(2.125));
      await page.screenshot({path:path.join(__dirname,'evidence','focus-'+width+'x'+height+'.png')});
      results.push({width,height,before:sample.before,after:distance});
    }
    const anchors=await page.evaluate(()=>{
      const {vines}=violetForest.world;
      let weight=0,pins=0;
      for(const s of vines.spans){
        for(const index of s.kind==='sling'?[s.first,s.first+s.steps*s.sides]:[s.first]){
          for(let k=0;k<s.sides;k++){weight=Math.max(weight,vines.motion[(index+k)*3]);pins++;}
        }
      }
      // All wind terms multiply this weight. The displacement bound applies at any wind phase.
      return {pins,maxWeight:weight,maxDisplacementMetres:weight*Math.hypot(.077,.035)};
    });
    assert.ok(anchors.maxDisplacementMetres<1e-12);
    const summary={results,anchors};
    fs.writeFileSync(path.join(__dirname,'evidence','inspection.json'),JSON.stringify(summary,null,2)+'\n');
    console.log(summary);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
