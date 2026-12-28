"""Execute real R16 scene construction/collision code in Node, no renderer or synthetic geometry.
The small DOM shim provides only 2D canvas plumbing; no frame or visual claim from this test."""
from pathlib import Path
import json,subprocess,hashlib,sys
P=Path(__file__).resolve().parent
head=(P/'entry-head.mjs').read_text();kit=(P/'art-kit.source.js').read_text();tail=(P/'entry-tail.mjs').read_text()
head=head.replace("import * as T from","import * as THREE_SOURCE from",1).replace('globalThis.THREE=T;',"""class NoRenderer{constructor(){this.shadowMap={};this.info={};this.domElement={addEventListener(){}}} setPixelRatio(){}setSize(){}}
const T={...THREE_SOURCE,WebGLRenderer:NoRenderer};globalThis.THREE=T;globalThis.window=globalThis;globalThis.devicePixelRatio=1;globalThis.innerWidth=844;globalThis.innerHeight=490;globalThis.addEventListener=()=>{};globalThis.location={search:''};
globalThis.document={body:{appendChild(){},dataset:{}},createElement(){let bytes;let ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(i){bytes=i},getImageData(){return bytes}}, {get(o,k){return k in o?o[k]:()=>{}}});return{width:0,height:0,getContext:()=>ctx}}};
import fs from 'node:fs';""")
# Only substitute display adapters; keep all geometry, seed draws, transforms, obstacle shapes, triangles, tested narrowphase.
needle='const finalClockCheck=createClockComposition'
tail=tail.replace(needle,"""if(process.env.CROWN_TRIAL_ANGLE){let crown=fallenClock.getObjectByName('thick original style former mounting crown'),a=Number(process.env.CROWN_TRIAL_ANGLE)-.32;crown.position.applyAxisAngle(V(0,0,1),a);crown.rotation.z+=a;fallenClock.updateWorldMatrix(true,true)}
   """+needle)
old="if(state.clockComposition.enabled&&(!actual.valid||JSON.stringify(actual.pose.position)!==JSON.stringify(selectedOriginal.position)))throw Error('final masonry clock collision/seat regression');"
tail=tail.replace(old,"""const candidateUnchanged=JSON.stringify(actual.pose.position)===JSON.stringify(selectedOriginal.position);
   for(let x of colliders)x.userData.aabb=new T.Box3().setFromObject(x);let routeCpu=sampleRoute();
   let report={runtime:'Node CPU geometry only; no GPU claim',angle:Number(process.env.CROWN_TRIAL_ANGLE||.32),valid:actual.valid,routeCpu,candidateUnchanged,pose:actual.pose,verify:actual.verify.minimumGapAfter,projection:actual.projection,collision:actual.collision,supportObjects:Object.keys(clockObstacles),clockArt:state.clockArt};
   fs.writeFileSync('qa/world-cpu-'+(process.env.CROWN_TRIAL_ANGLE||'default')+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify({angle:report.angle,valid:report.valid,poseUnchanged:report.candidateUnchanged,route:report.routeCpu,terrain:report.verify,collisions:report.collision.overlaps.length,containments:report.collision.containedParts.length}));return;""")
tail=tail.replace("main().catch(e=>{","main().catch(e=>{process.exitCode=1;")
dst=P/'cpu-exact-entry.mjs';dst.write_text(head+'\n'+kit+'\n'+tail)
subprocess.run(['node',str(dst)],cwd=P,check=True)
