import fs from 'node:fs';import crypto from 'node:crypto';
import path from 'node:path';import {pathToFileURL} from 'node:url';
const sourceDir=path.resolve(process.env.R4_SOURCE_DIR||'../violet-hero-source');
const imp=f=>import(pathToFileURL(path.join(sourceDir,f)).href);
const T=await imp('node_modules/three/build/three.module.js');
const {initialize,build,animate,createMaterials}=await imp('models.mjs');
const {jumpTiming,distance}=await imp('gait.mjs');
await initialize();
let frames=[],samples=0;
const names=['idle','walk','run','attack','jump'],durations=[1.48,1.48,.76,1.46,1.60];
const toUm=x=>Math.round(x*1e6);
for(let c of [4,6]){
 let m=build(c,createMaterials(null));
 for(let a=0;a<5;a++){
  let ticks=Array.from({length:41},(_,i)=>i*25000);
  if(a===4)ticks=[...new Set([...ticks,319990,320000,320010,550000,779990,780000,780010])].sort((a,b)=>a-b);
  // Repeat seam not included: q=1 starts the next cycle and is checked as explicit seam sample.
  for(let k=0;k<ticks.length;k++){
   let q=ticks[k],p=animate(m,names[a],q/1e6*durations[a]),mask=0,ground=[0,0,0,0,0,0],worldZ=[0,0,0,0,0,0],worldX=[0,0,0,0,0,0],err=0;
   for(let i=0;i<c;i++){
    let l=p.legs[i];if(l.stance)mask|=1<<i;let min=Infinity,v=new T.Vector3();
    for(let {sk} of m.legs[i].parts)for(let j=0;j<sk.geometry.attributes.position.count;j++){sk.getVertexPosition(j,v);v.applyMatrix4(sk.matrixWorld);min=Math.min(min,v.y);samples++}
    ground[i]=toUm(min);worldZ[i]=toUm(l.ankle[2]+p.rootZ);worldX[i]=toUm(l.ankle[0]);err=Math.max(err,Math.abs(distance(l.hip,l.knee)-l.l1),Math.abs(distance(l.knee,l.ankle)-l.l2));
   }
   let phase=a!==4?0:q<=320000?1:q<780000?2:3;
   // Preserve actual observed phase independently of the expected tick table. Runtime resets at exact cycle end.
   let observedPhase=a!==4?0:p.jump.phase==='launch'?1:p.jump.phase==='airborne'?2:3;
   frames.push({count:c,action:a,tick:q,phase:observedPhase,mask,ground,worldZ,worldX,root:toUm(p.rootZ),body:toUm(p.body.y),bone:Math.round(err*1e9)});
  }
 }
}
const srcFile=path.join(sourceDir,'Archivist4.html');let srcSHA=crypto.createHash('sha256').update(fs.readFileSync(srcFile)).digest('hex');
if(srcSHA!=='c31ed4b6ba9f5bcc15f1a7fd9bee40bad2364466b63f14fe0256a805e136efa4')throw Error('wrong R4 source');
fs.writeFileSync('trace.json',JSON.stringify({srcSHA,samples,frames},null,2));
const row=f=>'Frame { count: '+f.count+', action: '+f.action+', tick: '+f.tick+', phase: '+f.phase+', mask: '+f.mask+', ground: ['+f.ground.join(',')+'], z: ['+f.worldZ.join(',')+'], x: ['+f.worldX.join(',')+'], root: '+f.root+', body: '+f.body+', bone: '+f.bone+' }';
let text='// Actual measured private source model derived metrics only; no model/texture or raw mesh data.\nfn animqa.observed() -> [Frame; '+frames.length+'] {\n    [\n'+frames.map(row).join(',\n')+'\n    ]\n}\n';
fs.writeFileSync('observed.blood',text);console.log({srcSHA,samples,frames:frames.length});
