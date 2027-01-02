import assert from 'node:assert/strict';import {imageDataURL,decodeEmbeddedImage} from './embedded-image.mjs';
for(const n of [1,2,3,24574,24575,24576,24577,49151,49152,49153,1000001]){
 const source=Uint8Array.from({length:n},(_,i)=>(i*17+13)&255);for(const m of ['image/jpeg','image/png','image/webp']){
  const data=imageDataURL(source,m);assert(data.startsWith('data:'+m+';base64,'));assert.deepEqual(Buffer.from(data.split(',')[1],'base64'),Buffer.from(source));
 }
}
for(const p of [[new Uint8Array(), 'image/jpeg'],[[], 'image/png'],[new Uint8Array([0]),'image/svg+xml']])assert.throws(()=>imageDataURL(...p));
class FakeImage{set src(x){this.url=x;queueMicrotask(()=>this.onload())}}
class BadImage{set src(x){queueMicrotask(()=>this.onerror())}}
const q=Uint8Array.of(1,2,3),m='image/png';assert.equal(await decodeEmbeddedImage(q,m,{ImageClass:FakeImage,bitmap:async i=>i.url}),imageDataURL(q,m));assert((await decodeEmbeddedImage(q,m,{ImageClass:FakeImage,bitmap:async()=>{throw Error('disabled')}}))instanceof FakeImage);await assert.rejects(decodeEmbeddedImage(q,m,{ImageClass:BadImage}));
console.log(JSON.stringify({byteExactFixtures:33,invalid:3,interfaceCases:3,scope:'synthetic byte transport only; physical texture proof separate'}));
