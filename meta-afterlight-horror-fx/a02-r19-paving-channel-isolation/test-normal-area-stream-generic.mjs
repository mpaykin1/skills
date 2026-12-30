import assert from 'node:assert/strict';
import {heightToAreaNormal3To2} from './normal-area-from-height.mjs';import {areaNormal3To2} from './normal-area-resample.mjs';
let fixtures=0;for(let n of [3,6,9,12,15,24,30]){let H=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)H[y*n+x]=.02*(Math.sin(6.283185307179586*x/(n-1))+Math.cos(6.283185307179586*y/(n-1)));
 let b=new Uint8Array(4*n*n),period=n-1,step=1.42/period;const s=(i,j)=>H[((j+period)%period)*n+(i+period)%period];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let dx=(s(x+1,y)-s(x-1,y))/(2*step),dy=(s(x,y+1)-s(x,y-1))/(2*step),v=1/Math.hypot(dx,dy,1),i=(y*n+x)*4;b.set([Math.round((-.5*dx*v+.5)*255),Math.round((-.5*dy*v+.5)*255),Math.round((v*.5+.5)*255),255],i)}
 let a=areaNormal3To2(b,n,n).data;assert.deepEqual(heightToAreaNormal3To2(H,n,1.42).data,a);fixtures++;
}
console.log({fixtures,byteEquivalent:true});
