const fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),assert=require('node:assert/strict');
const base=fs.readFileSync('/tmp/infinite-winter-r15-art14/WinterInfinity-R15.html','utf8'),cand=fs.readFileSync('WinterInfinity-R16-ART38.html','utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),json=(s,n)=>{let a=s.indexOf('const '+n+'=')+('const '+n+'=').length;return JSON.parse(s.slice(a,s.indexOf(';',a)));};
let checks=0;const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m);};const ok=(a,m)=>{checks++;assert.ok(a,m);};
const donor=json(base,'WINTER_DONORS').filter(x=>x.kind==='lamp'),packer=json(base,'WINTER_CAGE_PACK'),extra=json(cand,'WINTER_FASTENER_PACK');
eq(json(cand,'WINTER_CAGE_PACK'),packer,'original source pack intact');eq(json(cand,'WINTER_DONORS'),json(base,'WINTER_DONORS'),'original donor prototypes exact');
function exec(s,mode){
 const a=s.indexOf('function createWinterCageStock'),b=s.indexOf('function createWinterAssetRenderer',a),fn=s.slice(a,b);
 const unpack=(blob,size)=>{let a=zlib.inflateSync(Buffer.from(blob,'base64'));eq(a.length,size);return new Uint8Array(a);};
 let vao=null,arr=null,element=null,bufs=new Map(),counter=0,draws=[],bound=new Map();
 const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,DYNAMIC_DRAW:4,FLOAT:5,TRIANGLES:6,UNSIGNED_SHORT:7,BLEND:8,SRC_ALPHA:9,ONE_MINUS_SRC_ALPHA:10,
 createVertexArray:()=>++counter,createBuffer:()=>++counter,bindVertexArray:v=>{vao=v;arr=bound.get(v)?.arr??null;element=bound.get(v)?.element??null;},bindBuffer:(t,b)=>{if(t===1)arr=b;else{element=b;bound.set(vao,{...bound.get(vao),element:b});}},bufferData:(t,data)=>{bufs.set(t===1?arr:element,Buffer.from(data.buffer,data.byteOffset,data.byteLength));},
 enableVertexAttribArray:()=>{},vertexAttribPointer:(i)=>{if(i===0)bound.set(vao,{...bound.get(vao),arr});},vertexAttribDivisor:()=>{},uniform3f:()=>{},uniform1f:()=>{},uniform1i:()=>{},disable:()=>{},enable:()=>{},depthMask:()=>{},blendFunc:()=>{},
 drawElementsInstanced:(mode,n,typ,off,count)=>{const v=bound.get(vao);draws.push({n,off,count,vertex:sha(bufs.get(v.arr)),index:sha(bufs.get(v.element)),instance:sha(bufs.get(arr)),vertexBytes:bufs.get(v.arr).length,indexBytes:bufs.get(v.element).length});},deleteVertexArray:()=>{},deleteBuffer:()=>{}};
 const rotated=(a,yaw,s)=>{const x=a[0]*s[0],y=a[1]*s[1],z=a[2]*s[2],c=Math.cos(yaw),n=Math.sin(yaw);return[c*x-n*z,y,n*x+c*z];};
 const stock=new Function('gl','plan','unifiedUnpack','WINTER_FASTENER_PACK','pack',fn+';return createWinterCageStock(gl,plan,pack);')(gl,{rotated},unpack,extra,packer);
 if(mode!==undefined)stock.setFastener(mode);stock.reset();
 const items=[];for(let i=0;i<donor.length;i++)for(const phase of [1,4]){let proto=donor[i],p={proto,emitter:[proto.emitter[0]+i*2,proto.emitter[1],proto.emitter[2]+i*3],yaw:i*.73,s:[.93,1.04,1.07]};let item={p,phase,z:42+2*i,fresh:true};ok(stock.attach(item));items.push(item);}
 stock.draw({},800);return {stock,items,draws:draws.slice(),stats:stock.stats(),switchTo(mode){stock.setFastener(mode);stock.reset();for(const item of items)ok(stock.attach(item));draws.length=0;stock.draw({},800);return {draws:draws.slice(),stats:stock.stats()};}};
}
const ref=exec(base),off=exec(cand,0),on=exec(cand,1),mask=exec(cand,2);
eq(off.draws,ref.draws,'actual original renderer stock OFF draw calls/geometry/instance bytes');
eq(on.draws.length,ref.draws.length,'draw count retained');eq(mask.draws,on.draws,'mask no geometry changes');
eq(on.stats.cagePartInstances,ref.stats.cagePartInstances,'instances retained');
eq(on.stats.cageTriangles-ref.stats.cageTriangles,960,'2 instances per family, 480 new triangles each pair');
eq(on.stats.fastenerTriangles,960,'actual counted fasteners');
for(let j=0;j<ref.items.length;j++){
 const a=ref.items[j],b=on.items[j];eq(a.cageType,b.cageType);eq(a.cage[0].origin,b.cage[0].origin);eq(a.cage[0].yaw,b.cage[0].yaw);
 eq(a.cage[1].m.V,b.cage[1].m.V);eq(a.cage[1].m.I,b.cage[1].m.I);
 const m=a.cage[0].m,n=b.cage[0].m;eq(n.V.subarray(0,m.V.length),m.V);
 eq(n.I.subarray(0,m.opaqueIndices),m.I.subarray(0,m.opaqueIndices));
 eq(n.I.subarray(n.opaqueIndices),m.I.subarray(m.opaqueIndices));
 for(let k=0;k<m.opaqueIndices;k+=17)eq(ref.stock.pos(a,a.cage[0],k),on.stock.pos(b,b.cage[0],k),'actual source transform unchanged');
 const pack=extra.find(x=>x.id===a.cageType),raw=zlib.inflateSync(Buffer.from(pack.blob,'base64'));
 eq(Buffer.from(n.V.buffer,n.V.byteOffset+m.V.byteLength,pack.verticesBytes),raw.subarray(0,pack.verticesBytes),'appended geometry exact source adaptation');
}
const back=on.switchTo(0);eq(back.draws,ref.draws,'same-instance OFF exact original batch');eq(back.stats.cageGpuBytes,ref.stats.cageGpuBytes,'same-instance OFF exact resident GPU bytes');eq(back.stats.cageSharedBytes,ref.stats.cageSharedBytes,'same-instance OFF exact CPU residency');
const again=on.switchTo(1);eq(again.draws,on.draws,'same-instance reON exact batches');eq(again.stats.cageGpuBytes,on.stats.cageGpuBytes,'no duplicate GPU cache retained');eq(again.stats.cageSharedBytes,on.stats.cageSharedBytes,'no duplicate CPU cache retained');
assert.throws(()=>on.stock.setFastener(7));checks++;
const r={checks,originalDraws:ref.draws.length,offDraws:off.draws.length,onDraws:on.draws.length,originalTriangles:ref.stats.cageTriangles,activeTriangles:on.stats.cageTriangles,sourceInstances:ref.stats.cagePartInstances,addedTriangles:on.stats.fastenerTriangles,oldResidentBytes:ref.stats.cageSharedBytes,newResidentBytes:on.stats.cageSharedBytes,oldGpuBytes:ref.stats.cageGpuBytes,newGpuBytes:on.stats.cageGpuBytes,sameInstanceOffReonExact:true,offExactDrawBytes:true,sourceVPrefixAndISuffixExact:true,sourceTransformsExact:true,basePackSha:sha(JSON.stringify(packer)),extraPackSha:sha(JSON.stringify(extra)),scope:'actual R15 and R16 stock functions executed from exact HTML with deterministic mocked GL; no browser or driver runtime scene claim'};
fs.writeFileSync('stock-receipt.json',JSON.stringify(r,null,2)+'\n');console.log(r);
