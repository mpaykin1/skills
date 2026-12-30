import fs from 'node:fs';
import crypto from 'node:crypto';
import {parseHandGLB,evaluate,cpuSkin} from '../time-bridge-r15-quant/hand-skin-core.mjs';
import {installDigitRig,skinRuntime,DIGITS} from '../time-bridge-r15-quant/source-digit-rig.mjs';
let side=Number(process.argv[2]);if(side!==0&&side!==1)throw Error('side');
let path='../time-bridge-r15-quant/candidate/'+(side===0?'Robo-Hand-2K.glb':'SciFi-Hand-Glove-2K.glb'),b=fs.readFileSync(path);
let sha=crypto.createHash('sha256').update(b).digest('hex'),expected=['308f1482343413edae6c095edf2b68a54e5b27954b518313c97a2b7063ad2ff9','6e7e007bf88ac79ea386887bf4a1ff8486eac54d2b6e20acc1d285ab3b48eccd'][side];if(sha!==expected)throw Error('source mismatch');
let a=parseHandGLB(b),rest=a.primitives.map(q=>cpuSkin(q,evaluate(a))),rig=installDigitRig(a),maps=[],indices=[],labels=[],weights=[],js=[],weld=new Map(),offset=0;
for(let k=0;k<a.primitives.length;k++){let p=rest[k],q=a.primitives[k],m=new Uint32Array(p.length/3),l=new Uint8Array(m.length),wt=new Uint16Array(m.length*4),ids=new Uint8Array(m.length*4);for(let i=0;i<m.length;i++){let key=[0,1,2].map(c=>Math.round(p[i*3+c]/rig.scale*1e6)).join(','),v=weld.get(key);if(v===undefined){v=weld.size;weld.set(key,v);}m[i]=v;if(q.runtimeSourceSkin){l[i]=q.J[i*4];wt.set(q.W.subarray(i*4,i*4+4),i*4);ids.set(q.J.subarray(i*4,i*4+4),i*4);}else wt[i*4]=65535;}
 maps.push(m);indices.push(Uint32Array.from(q.I,x=>x+offset));labels.push(l);weights.push(wt);js.push(ids);offset+=m.length;}
const buf=x=>Buffer.concat(x.map(v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)));
let phases=process.argv[3]?JSON.parse(process.argv[3]):[.25,.5,.75,1];if(!Array.isArray(phases)||phases.length<1||phases.length>32||phases.some(v=>!Number.isFinite(v)||v<=0||v>1))throw Error('bounded source phases');let frames=phases.map(phase=>{let wrist=rig.pose(side,phase,0,false),full=rig.pose(side,phase,0,true);return {wrist:wrist.palettes[0].slice(16*16,17*16),wristOnly:a.primitives.map(q=>skinRuntime(q,wrist)),full:a.primitives.map(q=>skinRuntime(q,full))}});
let neutral=a.primitives.map(q=>skinRuntime(q,rig.pose(side,0,0,false)));if(!buf(neutral).equals(buf(rest)))throw Error('rest changed');
let header={side,sha,vertices:offset,faces:indices.reduce((s,x)=>s+x.length/3,0),weld:weld.size,scale:rig.scale,DIGITS,restSha:crypto.createHash('sha256').update(buf(rest)).digest('hex'),frames:phases};
let h=Buffer.from(JSON.stringify(header)),len=Buffer.alloc(4);len.writeUInt32LE(h.length);
process.stdout.write(len);process.stdout.write(h);
for(let x of [rest,indices,maps,labels,weights,js])process.stdout.write(buf(x));
for(let f of frames){process.stdout.write(buf([f.wrist]));process.stdout.write(buf(f.wristOnly));process.stdout.write(buf(f.full))}
