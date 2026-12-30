import assert from 'node:assert/strict';import fs from 'node:fs';import {restorePositionBits,restorePoseBits} from './precision-codec.mjs';
const p=new Float32Array([1.0,2.0,3.0,0.0,0.5,-1]);const u=new Uint32Array(p.buffer),target=Uint32Array.from(u);target[0]+=1;target[2]-=2;target[3]=0x80000000;target[5]+=4;
const enc=[];for(let c=0;c<3;c++)for(let i=0;i<2;i++){let d=(target[i*3+c]-u[i*3+c])|0,v=(d<<1^d>>31)>>>0;while(v>127){enc.push(v&127|128);v>>>=7}enc.push(v)}
const actual=restorePositionBits(p.slice(),Uint8Array.from(enc));assert.deepEqual(new Uint32Array(actual.buffer),target);
assert.throws(()=>restorePositionBits(p.slice(),Uint8Array.from(enc.slice(0,-1))));
assert.throws(()=>restorePositionBits(p.slice(),Uint8Array.from([...enc,0])));
assert.throws(()=>restorePositionBits(new Float32Array(3),new Uint8Array([0x80,0,0,0])));
assert.throws(()=>restorePositionBits(new Float32Array(3),new Uint8Array([255,255,255,255,127,0,0])));
const frames=3,joints=2,arr=new Float32Array(frames*joints*16);for(let i=0;i<arr.length;i++)arr[i]=Math.sin(i*.13)*3;let w=new Uint32Array(arr.buffer),z=new Uint8Array(w.length*4),at=0;for(let k=0;k<16;k++)for(let j=0;j<joints;j++)for(let t=0;t<frames;t++,at++){let v=w[(t*joints+j)*16+k];for(let b=0;b<4;b++)z[b*w.length+at]=(v>>>(8*b))&255;}
assert.deepEqual(new Uint32Array(restorePoseBits(z,frames,joints).buffer),w);assert.throws(()=>restorePoseBits(z.subarray(1),frames,joints));
let n=z.slice();for(let c=0;c<4;c++)n[c*w.length]=255;assert.throws(()=>restorePoseBits(n,frames,joints));
const r={tests:8,positive:['signed zero and finite bit delta exact','source matrix bitplanes exact'],negative:['truncated','trailing','noncanonical','overflow','matrix length','matrix nonfinite']};fs.writeFileSync('precision-fixture.json',JSON.stringify(r,null,2));console.log(r)
