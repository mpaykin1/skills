import assert from 'node:assert/strict';import {regionCoordinates as uv,NEON_GI_CONTRACT as c,createNeonGITexture} from './receiver.mjs';
let cases=0;
for(let r=0;r<8;r++)for(let k=0;k<6;k++)for(const q of [[0,0,0],[1,1,1],[.5,.5,.5],[.01,.99,.05]]){
 const a=uv(k,r,q).map((v,i)=>v*c.dims[i]),b=[k%3*26+1+q[0]*24,Math.floor(k/3)*26+1+q[1]*24,r*26+1+q[2]*24];for(let i=0;i<3;i++)assert(Math.abs(a[i]-b[i])<1e-9);cases++;
}
for(const x of [[-1,0,[0,0,0]],[6,0,[0,0,0]],[0,8,[0,0,0]],[0,1,[2,0,0]],[1,1,[0,NaN,0]]])assert.throws(()=>uv(...x));
assert.throws(()=>createNeonGITexture({},new Uint8Array(0)));
console.log(JSON.stringify({coordinateCases:cases,invalidCases:6,linearCap:c.linearCap,exactThreeDirectionalSamples:true,atlasTextureBytes:c.dims.reduce((a,b)=>a*b,3)}));
