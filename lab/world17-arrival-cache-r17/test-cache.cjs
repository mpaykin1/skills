'use strict';
const assert=require('node:assert/strict');
let calls=0;const W=[[1,0,0],[0,1,0],[0,0,1]];
function getRaw(vertices,q,offset){calls++;const a=vertices[q];return {p:[a[0]+offset,a[1]*1.1,a[2]-.1],n:[a[3],a[4],a[5]],uv:[a[6],a[7]]}}
function clip(poly){let out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a.p[2]<=0,ib=b.p[2]<=0;if(ia)out.push(a);if(ia!==ib){const t=a.p[2]/(a.p[2]-b.p[2]),v={};for(const k of ['p','n','uv','w'])v[k]=a[k].map((x,i)=>x+(b[k][i]-x)*t);v.p[2]=0;out.push(v)}}return out}
function render(vertices,indices,offset,cacheOn){const c=new Array(vertices.length),map=new Map,words=[],idx=[];calls=0;let prov=0;
 function get(q,j){let a=cacheOn&&c[q];if(!a){a=getRaw(vertices,q,offset);if(cacheOn)c[q]=a}return {...a,w:W[j],cache:cacheOn?a:null}}
 for(let i=0;i<indices.length;i+=3){const orig=[get(indices[i],0),get(indices[i+1],1),get(indices[i+2],2)];if(orig.every(v=>v.p[2]>=-1e-10))continue;const poly=orig.every(v=>v.p[2]<=0)?orig:clip(orig);for(let j=1;j<poly.length-1;j++)for(const v of [poly[0],poly[j],poly[j+1]]){
  for(const k of ['p','n','uv'])for(let n=0;n<v[k].length;n++){let q=orig.reduce((r,x,i)=>r+x[k][n]*v.w[i],0);assert(Math.abs(q-v[k][n])<1e-8);prov++}
  let w,key;if(v.cache?.words){w=v.cache.words;key=v.cache.key}else{w=[...v.p,...v.n,...v.uv].map(Math.fround);key=w.join(',');if(v.cache){v.cache.words=w;v.cache.key=key}}let i=map.get(key);if(i===undefined){map.set(key,i=words.length/8);words.push(...w)}idx.push(i)
 }}return{words:new Float32Array(words),idx:new Uint32Array(idx),calls,prov}}
let fixtures=0,oldCalls=0,newCalls=0,checkedBytes=0;for(let f=0;f<30;f++){const vertices=Array.from({length:101},(_,i)=>Array.from({length:8},(_,j)=>Math.sin((i+1)*(j+2)*.172+f))),indices=[];for(let j=0;j<200;j++)indices.push(j%99,(j+3)%99,(j+5)%99);
 const a=render(vertices,indices,f*.25,false),b=render(vertices,indices,f*.25,true);assert.deepEqual(a.words,b.words);assert.deepEqual(a.idx,b.idx);oldCalls+=a.calls;newCalls+=b.calls;checkedBytes+=a.words.byteLength+a.idx.byteLength;fixtures++;
 // A different mesh/instance transform must not reuse old values.
 const q=render(vertices,indices,f*.25+1,true);assert.notDeepEqual(q.words,b.words);
}
console.log(JSON.stringify({fixtures,oldTransformCalls:oldCalls,cachedTransformCalls:newCalls,exactBytes:checkedBytes,scope:'synthetic indexed clipping and per-instance cache lifetime'}))
