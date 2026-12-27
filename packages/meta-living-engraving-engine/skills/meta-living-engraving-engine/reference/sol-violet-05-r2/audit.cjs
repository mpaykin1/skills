'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {PNG}=require('pngjs');

const evidence=path.join(__dirname,'evidence');
const origin='http://127.0.0.1:4412/';
const camera={eye:[1.8,2.45,13],aim:[0,5.35,-.4],fov:54};
const roi={left:.29,right:.71,top:.25,bottom:.61};
function save(name,raw,w,h) {
  const png=new PNG({width:w,height:h});
  const bytes=Buffer.from(raw,'base64');
  for(let y=0;y<h;y++)bytes.copy(png.data,4*y*w,4*(h-1-y)*w,4*(h-y)*w);
  fs.writeFileSync(path.join(evidence,name+'.png'),PNG.sync.write(png));
}

function audit(d) {
  const f=violetForest, renderer=f.renderer, width=480,height=320;
  const target=new THREE.WebGLRenderTarget(width,height);
  function render(){
    renderer.setRenderTarget(target);
    f.draw(2.125);
    const rgba=new Uint8Array(width*height*4);
    renderer.readRenderTargetPixels(target,0,0,width,height,rgba);
    renderer.setRenderTarget(null);
    return rgba;
  }
  f.look(d.camera.eye,d.camera.aim);
  function encode(bytes){
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(binary);
  }
  const layers=[],depths=[];
  for(const tree of f.world.grove){
    f.isolate(tree.id);
    f.diagnostics(1,tree.id+1);
    const image=render();
    layers.push(encode(image));
    depths.push(image);
  }
  f.isolate('arch');f.diagnostics(1,13);
  const arch=render();
  layers.push(encode(arch));
  depths.push(arch);
  const depthCounts={},composite=new Uint8Array(width*height*4);
  let spread=0;
  for(let y=Math.floor((1-d.roi.bottom)*height);y<Math.ceil((1-d.roi.top)*height);y++){
    for(let x=Math.floor(d.roi.left*width);x<Math.ceil(d.roi.right*width);x++){
      const n=(y*width+x)*4;
      const hits=depths.map(img=>[img[n+2],img[n]*256+img[n+1]]).filter(([id])=>id>0).sort((a,b)=>a[1]-b[1]);
      const separated=hits.filter((hit,i)=>i===0||hit[1]>hits[i-1][1]);
      depthCounts[separated.length]=(depthCounts[separated.length]||0)+1;
      if(separated.length>=3)spread=Math.max(spread,separated.at(-1)[1]-separated[0][1]);
      composite.set([Math.min(255,55*separated.length),separated.length>=3?255:0,0,255],n);
    }
  }
  const scar=f.world.grove[0].wood.spans.find(s=>s.kind==='scar');
  const tip=scar.rings.at(-1),axis=tip.clone().sub(scar.rings.at(-2)).normalize();
  const eye=tip.clone().addScaledVector(axis,1.25).add(new THREE.Vector3(.12,.1,.16));
  f.isolate(0);
  const macro=[];
  for(const [label,aim,position] of [
    ['fresh',tip,eye],
    ['old',f.world.grove[0].trunk.rings[3],f.world.grove[0].trunk.rings[3].clone().add(new THREE.Vector3(1.1,.35,1.25))]
  ]){
    f.look(position.toArray(),aim.toArray());
    f.diagnostics(0);f.terrainMesh.visible=false;
    const beauty=render();
    f.diagnostics(2);const maps=render();
    f.diagnostics(3);const moss=render();
    let cutPixels=0,mossPixels=0,mossOnFresh=0,mossWithoutFactors=0;
    for(let j=0;j<moss.length;j+=4){
      if(moss[j+1]>245){cutPixels++;if(moss[j]>0||maps[j]>0)mossOnFresh++;}
      if(moss[j]>12){
        mossPixels++;
        if(maps[j]===0||maps[j+1]===0||maps[j+2]===0||maps[j+3]===0)mossWithoutFactors++;
      }
    }
    macro.push({label,cutPixels,mossPixels,mossOnFresh,mossWithoutFactors,
      beauty:encode(beauty),maps:encode(maps),moss:encode(moss)});
  }
  target.dispose();
  return {layers,composite:encode(composite),macro,depthCounts,spread,width,height};
}

async function motion(page) {
  const all=await page.evaluate(()=>{
    const f=violetForest, flow=f.foliage.geometry.attributes.flow.array;
    const p=f.foliage.geometry.attributes.position, leaf=Math.floor(p.count/11/9);
    const focus=new THREE.Vector3().fromBufferAttribute(p,leaf*11+5);
    const eye=focus.clone().add(new THREE.Vector3(.7,.28,1.55));
    f.isolate(-1);f.foliage.visible=true;f.diagnostics(0);f.terrainMesh.visible=false;
    f.look(eye.toArray(),focus.toArray());
    const r=f.renderer,w=256,h=176,rt=new THREE.WebGLRenderTarget(w,h);
    f.camera.aspect=w/h;f.camera.updateProjectionMatrix();
    const frames=[];
    const rgba=new Uint8Array(w*h*4);
    for(let i=0;i<120;i++){
      r.setRenderTarget(rt);f.draw(i/24);r.readRenderTargetPixels(rt,0,0,w,h,rgba);
      let gray='';
      for(let y=h-1;y>=0;y--)for(let x=0;x<w;x++){
        const k=(y*w+x)*4;
        gray+=String.fromCharCode(Math.round(.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2]));
      }
      frames.push(btoa(gray));
    }
    r.setRenderTarget(null);rt.dispose();
    const tips=[];
    for(let i=5;i<p.count;i+=11)tips.push(flow[3*i+1]);
    return {w,h,frames,tips};
  });
  const {frames,tips,w,h}=all;
  fs.writeFileSync(path.join(evidence,'leaf-frames.gray'),Buffer.concat(frames.map(s=>Buffer.from(s,'base64'))));
  fs.writeFileSync(path.join(evidence,'leaf-sampling.json'),JSON.stringify({w,h,fps:24,frames:120,tips}));
}

(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const page=await b.newPage({viewport:{width:960,height:640},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route(origin+'**',r=>r.fulfill({path:path.join(__dirname,'Violet-Forest-HQ.html'),contentType:'text/html'}));
    await page.goto(origin+'?probe');
    await page.waitForFunction(()=>window.violetForest?.frames>0,{},{timeout:90000});
    if(process.argv.includes('--motion')){
      await motion(page);
    }else{
      const result=await page.evaluate(audit,{camera,roi});
      const {width,height,layers,composite,macro,...depth}=result;
      layers.forEach((raw,i)=>save('depth-'+String(i+1).padStart(2,'0'),raw,width,height));
      save('roi-overlap',composite,width,height);
      const moss=macro.map(({label,beauty,maps,moss,...stats})=>{
        save(label+'-macro',beauty,width,height);
        save(label+'-factors',maps,width,height);
        save(label+'-moss',moss,width,height);
        return {label,...stats};
      });
      const summary={camera,roi,referenceFrame:{seconds:2,width:990,height:512,
        normalizedROI:{left:.29,right:.71,top:.25,bottom:.61}},width,height,...depth,moss};
      fs.writeFileSync(path.join(evidence,'depth-moss.json'),JSON.stringify(summary,null,2)+'\n');
      assert.ok((depth.depthCounts[3]??0)+(depth.depthCounts[4]??0)>0);
      assert.ok(moss[0].cutPixels>0&&moss[1].mossPixels>0);
      assert.ok(moss.every(m=>m.mossOnFresh===0&&m.mossWithoutFactors===0));
      console.log(summary);
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
