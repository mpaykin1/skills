import {createFinalTexturePool} from './source-pool.mjs';
import assert from 'node:assert/strict';

let sid=0,id=0;
class Source{constructor(data){this.data=data;this.id=sid++;this.dataReady=true}}
const make=()=>createFinalTexturePool(Source);
const texture=(data,sampler=1,w=768)=>({isDataTexture:true,source:new Source({data,width:w,height:w}),id:id++,wrapS:sampler,wrapT:1,minFilter:1,magFilter:1,offset:{toArray:()=>[.1,.2]},repeat:{toArray:()=>[1,1]},get image(){return this.source.data},set image(v){this.source.data=v},dispose(){this.disposals=(this.disposals||0)+1}});
const a=new Uint8Array(768*768*4);a.fill(151);
let t=make(),x=texture(a),y=texture(a.slice()),different=a.slice();different[170]=152;
let z=texture(different),q=texture(a.slice(),3),small=texture(new Uint8Array(64*64*4),1,64);
t.register(x,'x');t.register(y,'y');t.register(z,'z');t.register(q,'q');t.register(small,'small');
assert.equal(x.source,y.source);assert.notEqual(x,z);assert.notEqual(x.source,z.source);assert.notEqual(x.source,q.source);assert.equal(y.disposals,1);
assert.equal(t.stats().reused,1);assert.equal(t.stats().groups,3);assert.equal(t.stats().eligible,4);assert.equal(t.stats().rows[0].uvExact,true);
const before=x.source;t.beforeUpdate(y,768);assert.notEqual(y.source,before);assert.equal(x.source,before);y.image={data:different,width:768,height:768};assert.equal(x.image.data[170],151);assert.equal(y.image.data[170],152);
t.register(y,'y2');assert.equal(y.source,z.source);t.beforeUpdate(small,768);assert.equal(small.disposals,1);t.finish();assert.equal(t.stats().detached,1);assert.equal(t.stats().reused,2);
console.log(JSON.stringify({...t.stats(),scope:"mock lifetime unit; real GPU allocation and native parity separately required"},null,2));
