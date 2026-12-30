import assert from 'node:assert/strict';
import {areaNormal3To2} from './normal-area-resample.mjs';
let cases=0;for(let w of [3,6,9,12,21])for(let h of [3,6,9,15]){
 const a=new Uint8Array(w*h*4);for(let i=0;i<a.length;i++)a[i]=(i%4===3?255:((i*i+23*i+77)%256));const got=areaNormal3To2(a,w,h);
 // independent rational interval overlap weights measured in half-pixel units
 for(let y=0;y<got.height;y++)for(let x=0;x<got.width;x++)for(let c=0;c<4;c++){
  let sum=0;for(let sy=Math.floor(y*1.5);sy<Math.ceil((y+1)*1.5);sy++)for(let sx=Math.floor(x*1.5);sx<Math.ceil((x+1)*1.5);sx++){
   let wy=Math.max(0,Math.min(2*(sy+1),3*(y+1))-Math.max(2*sy,3*y));let wx=Math.max(0,Math.min(2*(sx+1),3*(x+1))-Math.max(2*sx,3*x));
   sum+=wx*wy*a[(sy*w+sx)*4+c];
  }
  assert.equal(got.data[(y*got.width+x)*4+c],Math.floor((sum+4)/9));
 }cases++;
}
for(let bad of [[new Uint8Array(20),3,3],[new Uint8Array(16),2,2],[new Uint8Array(36),1,9],[new Float32Array(36),3,3],[new Uint8Array(36),3.5,3]])assert.throws(()=>areaNormal3To2(...bad));
let uni=new Uint8Array(3*3*4);for(let i=0;i<9;i++)uni.set([128,128,255,255],4*i);for(let i=0;i<4;i++)assert.deepEqual(Array.from(areaNormal3To2(uni,3,3).data.slice(i*4,i*4+4)),[128,128,255,255]);
console.log({cases,invalidRejected:5,flatNormalExact:true});
