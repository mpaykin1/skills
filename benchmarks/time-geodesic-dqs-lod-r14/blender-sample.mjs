import fs from 'node:fs';
import {parseHandGLB,evaluate,cpuSkin} from './hand-skin-core.mjs';
import {installDigitRig,skinRuntime} from './source-digit-rig.mjs';
const names=['Robo-Hand-2K','SciFi-Hand-Glove-2K'];let records=[];
for(let side=0;side<2;side++){
 let a=parseHandGLB(fs.readFileSync('../time-engine-gauntlet/requested-sketchfab/runtime-candidates/'+names[side]+'.glb')),base=evaluate(a),original=a.primitives.map(q=>cpuSkin(q,base)),rig=installDigitRig(a);let pose=rig.pose(side,1),samples=[];
 for(let k=0;k<a.primitives.length;k++){let q=a.primitives[k],src=original[k],pos=skinRuntime(q,pose);
 for(let i=0;i<q.count;i+=97){if(!q.J||!q.W||!q.W[4*i+1])continue;samples.push({p:Array.from(src.subarray(3*i,3*i+3)),j:Array.from(q.J.subarray(4*i,4*i+4)),w:Array.from(q.W.subarray(4*i,4*i+4)).map(x=>x/65535),expected:Array.from(pos.subarray(3*i,3*i+3))})}}
 records.push({name:names[side],palette:Array.from(pose.palettes[0]),samples});
}
fs.writeFileSync('blender-samples.json',JSON.stringify(records));
