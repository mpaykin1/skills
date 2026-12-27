'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {PNG} = require('pngjs');

const url = 'http://127.0.0.1:4411';
const evidence = path.join(__dirname, 'evidence');
const sizes = {width:864,height:576};
const file = variant => path.join(__dirname, 'Violet-Forest-' + variant + '.html');
const phase = 2.125;
const angles = [
  ['front',[1.8,2.45,13],[0,4.1,-.4]],
  ['right',[23,9,-6],[0,5,-6]],
  ['back',[-1,8,-36],[0,5,-7]],
  ['left',[-24,8,-7],[0,5,-7]],
  ['canopy',[.01,36,-8],[0,4,-8]],
  ['under',[.8,.65,3],[.15,7,-1]],
  ['bark',[-3.9,2.13,3.45],[-5.4,2.65,1.1]],
  ['far',[1.8,4.7,23],[0,4.4,-2]]
];

function pixels(a,b) {
  const p=PNG.sync.read(a).data, q=PNG.sync.read(b).data;
  assert.equal(p.length,q.length);
  let changed=0, sum=0, max=0, overlap=0, union=0;
  for(let j=0;j<p.length;j+=4){
    const d=Math.max(...[0,1,2].map(c=>Math.abs(p[j+c]-q[j+c])));
    if(d)changed++;
    max=Math.max(max,d);
    sum+=d;
    const x=p[j]>127, y=q[j]>127;
    if(x&&y)overlap++;
    if(x||y)union++;
  }
  return {changed:changed/(p.length/4), meanMaxChannelDelta:sum/(p.length/4), max, iou:union?overlap/union:null};
}

async function load(browser,variant,seed,viewport=sizes) {
  const page=await browser.newPage({viewport,offline:true,isMobile:viewport.width<500,hasTouch:viewport.width<500});
  const issues=[];
  page.on('pageerror',error=>{issues.push(error.message);console.error(error);});
  page.on('console',message=>{if(message.type()==='error'){issues.push(message.text());console.error(message.text());}});
  await page.route(url+'/**',route=>{
    if(route.request().isNavigationRequest())return route.fulfill({path:file(variant),contentType:'text/html'});
    issues.push(route.request().url());
    return route.abort();
  });
  await page.goto(url+'/?probe&seed='+seed);
  await page.waitForFunction(()=>window.violetForest?.frames>0,{},{timeout:90000});
  await page.evaluate(()=>violetForest.freeze());
  return {page,issues};
}

async function capture(page, view, name, isolated, asMask=false) {
  await page.evaluate(([eye,aim,id,maskValue,t])=>{
    violetForest.isolate(id===null?undefined:id);
    violetForest.mask(maskValue);
    violetForest.look(eye,aim);
    violetForest.draw(t);
  },[view[1],view[2],isolated??null,asMask,phase]);
  return page.screenshot(name?{path:path.join(evidence,name+'.png')}:{});
}

function measure() {
  const api=violetForest, {grove,arch,vines,leaves}=api.world;
  const T=THREE;
  const vector=(x,y,z)=>new T.Vector3(x,y,z);
  const batches=[...grove.map(tree=>tree.wood),arch,vines,leaves];
  let openEdges=0,degenerate=0,invalidIndex=0,vertices=0,triangles=0;
  for(const batch of batches){
    vertices+=batch.position.length/3;
    triangles+=batch.index.length/3;
    for(const i of batch.index)if(i<0||i>=batch.position.length/3)invalidIndex++;
    for(const span of batch.spans){
      const edges=new Map();
      const vertex=i=>vector().fromArray(batch.position,3*i);
      for(let j=span.start;j<span.end;j+=3){
        const ids=batch.index.slice(j,j+3);
        if(new T.Triangle(...ids.map(vertex)).getArea()<1e-12)degenerate++;
        for(let k=0;k<3;k++){
          const a=ids[k],b=ids[(k+1)%3],key=Math.min(a,b)+':'+Math.max(a,b);
          const entry=edges.get(key)??[0,0];
          entry[0]++;
          entry[1]+=Math.sign(a-b);
          edges.set(key,entry);
        }
      }
      for(const [count,balance] of edges.values())if(count!==2||balance!==0)openEdges++;
    }
  }
  const v=(batch,i)=>vector().fromArray(batch.position,i*3);
  function nearest(point,parent,batch) {
    const tri=new T.Triangle(), closest=vector();
    let distance=Infinity;
    for(let j=parent.start;j<parent.end;j+=3){
      tri.set(v(batch,batch.index[j]),v(batch,batch.index[j+1]),v(batch,batch.index[j+2]));
      distance=Math.min(distance,tri.closestPointToPoint(point,closest).distanceTo(point));
    }
    return distance;
  }
  let attachment=0,contact=0,minDrape=Infinity,minSag=Infinity,slings=0,connectorErrors=0;
  for(const vine of vines.spans){
    attachment=Math.max(attachment,nearest(vine.rings[0],vine.parent,vine.parentBatch));
    if(vine.kind==='sling'){
      slings++;
      attachment=Math.max(attachment,nearest(vine.rings.at(-1),vine.parent,vine.parentBatch));
      const chord=vine.rings[0].clone().lerp(vine.rings.at(-1),.5);
      minSag=Math.min(minSag,chord.y-vine.rings[Math.round(vine.steps/2)].y);
    }else minDrape=Math.min(minDrape,vine.rings[0].y-vine.rings.at(-1).y);
  }
  let rootSamples=0,maxGroundError=0,maxRootGap=0,maxRootGapAfterCollar=0;
  const ray=new T.Raycaster();
  for(const tree of grove){
    for(const span of tree.wood.spans){
      if(span.parent&&!span.parent.rings.some(p=>p.distanceTo(span.rings[0])<.00001)&&span.kind==='branch')connectorErrors++;
      if(span.kind!=='root')continue;
      let groundHit=false;
      for(let i=0;i<=26;i++){
        const p=span.rings[i].clone().lerp(span.rings[i+1],.32);
        ray.set(vector(p.x,10,p.z),vector(0,-1,0));
        const intersection=ray.intersectObject(api.terrainMesh,false)[0];
        if(!intersection)throw Error('Missing terrain under root');
        rootSamples++;
        maxGroundError=Math.max(maxGroundError,Math.abs(intersection.point.y-api.height(p.x,p.z)));
        let bottom=Infinity;
        for(let k=0;k<span.sides;k++){
          bottom=Math.min(bottom,v(tree.wood,span.first+i*span.sides+k).lerp(v(tree.wood,span.first+(i+1)*span.sides+k),.32).y);
        }
        const gap=bottom-intersection.point.y;
        maxRootGap=Math.max(maxRootGap,gap);
        if(i>4)maxRootGapAfterCollar=Math.max(maxRootGapAfterCollar,gap);
        if(gap<=.02)groundHit=true;
      }
      if(groundHit)contact++;
    }
  }
  const displacement=(weight,phase,t,leaf)=>[
    weight*(.077+.027*leaf)*Math.sin((leaf?.68:1.32)*t+phase),
    weight*.013*leaf*Math.cos((leaf?.68:1.32)*t+phase),
    weight*.035*Math.cos(((leaf?.68:1.32)*t+phase)*.72+phase*.4)];
  const norms=points=>Math.max(...points.map(p=>Math.hypot(...p)));
  const timeline=Array.from({length:120},(_,i)=>i/24);
  const maxTip=Math.max(...vines.spans.map(s=>norms(timeline.map(t=>displacement(1,s.phase,t,0)))));
  const minTip=Math.min(...vines.spans.map(s=>norms(timeline.map(t=>displacement(1,s.phase,t,0)))));
  const arrays = new Set(api.selectable.flatMap(({geometry:g})=>[g.index.array,
    ...Object.values(g.attributes).map(attribute=>attribute.array)]));
  const bufferBytes=[...arrays].reduce((sum,a)=>sum+a.byteLength,0);
  return {vertices,triangles,bufferBytes,rootSamples,maxGroundError,maxRootGap,maxRootGapAfterCollar,
    rootContact:contact,openEdges,degenerate,invalidIndex,connectorErrors,attachment,minSag,minDrape,slings,minTip,maxTip,
    trees:grove.map(t=>({seed:t.seed,donor:t.donorId,orientation:t.angle,
      levels:[1,2,3].map(n=>t.wood.spans.filter(s=>s.order===n).length)})),
    vines:vines.spans.length,leaves:leaves.position.length/33};
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const seed=45173;
    const hq=await load(browser,'HQ',seed);
    const report={seed,browser:browser.version(),phase, hq:await hq.page.evaluate(measure), parity:{}, seeds:{}};
    const renderer=await hq.page.evaluate(()=>{
      const gl=violetForest.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
      return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    });
    report.renderer=renderer;
    const screens={};
    for(const view of angles)screens[view[0]]=await capture(hq.page,view,'HQ-'+view[0]);
    const maskHQ={};
    for(const view of [angles[0],angles.at(-1)])maskHQ[view[0]]=await capture(hq.page,view,'HQ-arch-'+view[0],'arch',true);
    for(let i=0;i<12;i++){
      const bounds=await hq.page.evaluate(id=>{
        const mesh=violetForest.world.grove[id].mesh;
        mesh.geometry.computeBoundingBox();
        const box=mesh.geometry.boundingBox;
        return [box.getCenter(new THREE.Vector3()).toArray(),box.getSize(new THREE.Vector3()).length()];
      },i);
      const [c,r]=bounds;
      await capture(hq.page,['tree',[c[0],c[1]+r*.16,c[2]+r*.95],c],'tree-'+String(i+1).padStart(2,'0'),i,true);
    }
    const treeViewTarget=[-5.4,5.4,1];
    const viewpoints=[[0,2,16],[16,2,0],[0,2,-16],[-16,2,0],[0,17,.01],[0,-17,.01]];
    for (const [index, offset] of viewpoints.entries()) {
      const eye=offset.map((n, j)=>n+treeViewTarget[j]);
      await capture(hq.page,['model',eye,treeViewTarget],'model-01-side-'+(index+1),0);
    }
    assert.deepEqual(hq.issues,[]);
    await hq.page.close();
    const compact=await load(browser,'Compact',seed);
    report.compact=await compact.page.evaluate(measure);
    for(const view of [angles[0],angles[5],angles[6],angles.at(-1)]){
      report.parity[view[0]]=pixels(screens[view[0]],await capture(compact.page,view,'Compact-'+view[0]));
      report.parity[view[0]].reducedVineGroups=await compact.page.evaluate(()=>
        violetForest.vineGroups.filter(g=>g.buffer.index===g.far).length);
    }
    for(const view of [angles[0],angles.at(-1)]){
      const stats=pixels(maskHQ[view[0]],await capture(compact.page,view,'Compact-arch-'+view[0],'arch',true));
      report.parity['arch-'+view[0]]=stats;
      assert.ok(stats.iou>=.98);
    }
    console.log(JSON.stringify({hq:{...report.hq,trees:undefined},parity:report.parity}));
    assert.ok(report.parity.far.reducedVineGroups>0);
    assert.deepEqual(report.compact.trees,report.hq.trees);
    assert.ok(report.compact.bufferBytes<report.hq.bufferBytes);
    assert.ok(report.hq.trees.every(t=>t.levels.every(n=>n>0)));
    assert.equal(new Set(report.hq.trees.map(t=>t.seed)).size,12);
    assert.equal(report.hq.invalidIndex+report.hq.openEdges+report.hq.degenerate+report.hq.connectorErrors,0);
    assert.ok(report.hq.attachment<=.02);
    assert.ok(report.hq.minSag>.3&&report.hq.minTip>=.02&&report.hq.maxTip<=.15);
    assert.ok(report.hq.rootSamples>=1000&&report.hq.rootContact===72&&report.hq.maxRootGap<=.02);
    for(const variant of [7,920104]){
      const other=await load(browser,'Compact',variant,{width:414,height:690});
      report.seeds[variant]=await other.page.evaluate(()=>{
        const f=violetForest; return f.world.grove.map(tree=>[tree.seed,tree.donorId,tree.angle]);
      });
      await capture(other.page,angles[0],'seed-'+variant);
      assert.deepEqual(other.issues,[]);
      await other.page.close();
    }
    await compact.page.evaluate(()=>{violetForest.isolate();violetForest.mask(false);violetForest.draw(0);});
    const original=await compact.page.evaluate(()=>violetForest.camera.position.toArray());
    await compact.page.mouse.move(400,300);
    await compact.page.mouse.down();
    await compact.page.mouse.move(465,335,{steps:5});
    await compact.page.mouse.up();
    await compact.page.mouse.wheel(0,-120);
    await compact.page.waitForFunction(old=>violetForest.camera.position.distanceTo(new THREE.Vector3(...old))>.2,original);
    report.orbitAndZoom=true;
    assert.deepEqual(compact.issues,[]);
    for(const variant of ['HQ','Compact'])report[variant+'Bytes']=fs.statSync(file(variant)).size;
    fs.writeFileSync(path.join(evidence,'measurements.json'),JSON.stringify(report,null,2)+'\n');
    console.log('PASS',JSON.stringify({...report,hq:{...report.hq,trees:undefined},compact:undefined,seeds:undefined}));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
