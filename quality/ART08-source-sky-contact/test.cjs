const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),{performance}=require('perf_hooks');
const old=Function(fs.readFileSync(__dirname+'/ao-ambient.js','utf8')+';return bakePillarSkyAO')(),now=Function(fs.readFileSync(__dirname+'/ao.js','utf8')+';return bakePillarSkyAO')();
function box(x,z,h){let lo=[x-.25,0,z-.25],hi=[x+.25,h,z+.25],v=[];for(const y of [lo[1],hi[1]])for(const p of [[lo[0],lo[2]],[hi[0],lo[2]],[hi[0],hi[2]],[lo[0],hi[2]]])v.push([p[0],y,p[1]]);return [[0,1,2],[0,2,3],[4,6,5],[4,7,6],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]].map(t=>t.map(i=>v[i]))}
let rows=[],checks=0;
for(const [x,z,h]of [[0,0,2],[.5,-1,2.7],[-2,3,1.4]]){const S=[{status:'GROUNDED',triangles:box(x,z,h)},{status:'HOLD',triangles:box(10,0,2)}],surface=(x,z)=>x>1&&x<2&&z>0?null:0,normal=()=>[0,1,0],before=JSON.stringify(S),a=old(S,surface,normal,[-64,-64]),b=now(S,surface,normal,[-64,-64]);assert.equal(JSON.stringify(S),before);assert(b.stats.nonzero>0&&b.stats.hits>0&&b.stats.shadowHits>0);
for(let i=0;i<a.data.length;i++){assert.equal(a.data[i],b.data[2*i]);checks++;const X=-64+(i%512+.5)*.25,Z=-64+(Math.floor(i/512)+.5)*.25;if(surface(X,Z)===null){assert.equal(b.data[i*2],0);assert.equal(b.data[i*2+1],0)}}
rows.push({old:a.stats,linked:b.stats})}
assert.throws(()=>now([],()=>0,()=>[0,1,0],[-64,-64],{size:32}));console.log(JSON.stringify({checks,rows,ambientByteExact:true,sourceExact:true,invalidRejected:1},null,2));
