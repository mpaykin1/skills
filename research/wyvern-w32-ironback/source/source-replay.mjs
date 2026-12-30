import {generateSail,sourceSkin} from './generate_sail.mjs';
import {generateMorphs} from './pbd-replay.mjs';
import {restorePositionBits,restorePoseBits} from './precision-codec.mjs';
const clean=x=>{if(!Number.isFinite(x))throw Error('source morph nonfinite');return x===0?0:x};
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i&1)?(i>>>1)^0xedb88320:i>>>1;return i});
export function crc(x){let c=-1;for(let b of new Uint8Array(x.buffer,x.byteOffset,x.byteLength))c=(c>>>8)^crcTable[(c^b)&255];return(c^-1)>>>0}
function takeTyped(raw,offset,n,C){if(n%C.BYTES_PER_ELEMENT||offset+n>raw.length)throw Error('source PBD section range');return new C(raw.slice(offset,offset+n).buffer)}
function fallbackIDs(raw,mapping,count,n){let m=mapping.slice(),at=0,v=0,used=0;for(let i=0;i<m.length;i++)if(m[i]===4294967295){let u=0,b=0;while(at<raw.length&&b<=28){let x=raw[at++];u|=(x&127)<<b;if(!(x&128))break;b+=7}v+=(u>>>1)^-(u&1);if(v<0||v>=n||b>28)throw Error('source fallback range');m[i]=v;used++}if(at!==raw.length||used!==count||m.some(x=>x>=n))throw Error('source map count');return m}
export function replay(raw,meta,sail,mapping,check=true,progress=null){
 if(meta.format!=='W29-source-PBD-owner-replay'||meta.frames!==16||meta.iterations!==100||meta.relax!==false||meta.sourceVertices!==70982||meta.count!==mapping.length||meta.sizes.length!==7)throw Error('source PBD identity');
 let off=0;function take(C){let n=meta.sizes.shift();let a=takeTyped(raw,off,n,C);off+=n;return a}
 meta={...meta,sizes:meta.sizes.slice()};const map=fallbackIDs(take(Uint8Array),mapping,meta.fallbackCount,meta.sourceVertices),xor=take(Uint8Array),bad=take(Uint32Array),norm=take(Float32Array),poseBytes=take(Uint8Array),C=take(Float32Array),alt=take(Uint32Array);
 const g=generateSail(sail),P=g.pos,N=g.normals,n=meta.sourceVertices;
 if(meta.positionCodec!=='signed-ulp-delta-component-varint'||meta.poseCodec!=='component-joint-phase-byteplanes')throw Error('source precision codec');const B=restorePoseBits(poseBytes,meta.frames,sail.jointCount);if(check&&crc(B)!==meta.sourcePoseCRC)throw Error('source pose CRC');
 if(xor.length< P.length||bad.length*3!==norm.length||alt.length!==meta.alternateCount||B.length!==meta.frames*sail.jointCount*16||C.length!==(meta.frames+1)*6)throw Error('source PBD exact descriptor');
 if(check&&crc(xor)!==meta.sourcePositionResidualCRC)throw Error('source position residual CRC');restorePositionBits(P,xor);
 for(let i=0;i<bad.length;i++){if(bad[i]>=n||(i&&bad[i]<=bad[i-1]))throw Error('source normal index');N.set(norm.subarray(3*i,3*i+3),3*bad[i])}
 const J=new Uint8Array(n*4),W=new Float32Array(n*4);
 for(let i=0;i<n;i++){let a=sourceSkin(g,i,sail);J.set(a.joints,i*4);W.set(a.weights,i*4)}
 let T=new Uint32Array(meta.triangleCount*3),at=0,q=0,ai=0;for(let r of sail.records)for(let i=0;i<r.m;i++)for(let j=0;j<r.n;j++){let a=r.start+i*(r.n+1)+j,b=a+1,c=a+r.n+2,d=a+r.n+1,[x,y,z,w]=r.flip?[b,c,d,a]:[a,d,c,b],other=ai<alt.length&&alt[ai]===q;T.set(other?[x,y,w,y,z,w]:[x,y,z,x,z,w],at);at+=6;q++;if(other)ai++}if(at!==T.length||ai!==alt.length)throw Error('source triangle count');
 if(check&&(crc(P)!==meta.sourcePositionCRC||crc(T)!==meta.sourceTriangleCRC))throw Error('source geometry CRC');
 let t0=performance.now(),proof=generateMorphs(P,N,J,W,T,B,C,meta.frames,meta.iterations,progress,meta.relax),out=[];
 for(let i=0;i<12;i++){let f=meta.fields[i],step=f.ex.map(x=>2**x),a=proof.basis[i>>1],start=(i%2)*P.length,b=new Float32Array(map.length*3);for(let j=0;j<map.length;j++)for(let c=0;c<3;c++)b[j*3+c]=clean(Math.fround(Math.round(a[start+map[j]*3+c]/step[c])*step[c]));out.push(b)}
 const residual=takeTyped(raw,off,raw.length-off,Int32Array);if(residual.length!==meta.residualCount*3)throw Error('source PBD residual length');let prev=-1;for(let i=0;i<residual.length;i+=3){let field=residual[i],index=residual[i+1],delta=residual[i+2],key=field*meta.count*3+index;if(field<0||field>=12||index<0||index>=meta.count*3||key<=prev||delta===0||Math.abs(delta)>65536)throw Error('source PBD residual record');prev=key;out[field][index]=clean(Math.fround(out[field][index]+delta*2**meta.fields[field].ex[index%3]))}
 if(check){for(let i=0;i<12;i++)if(crc(out[i])!==meta.fields[i].crc32)throw Error('source morph CRC '+i)}
 delete proof.basis;return{arrays:out,ms:performance.now()-t0,proof,sourcePositionCRC:crc(P),sourceTriangleCRC:crc(T)}
}
