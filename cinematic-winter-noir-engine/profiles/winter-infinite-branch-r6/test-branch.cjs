const assert=require('node:assert/strict'),{createBranchWinterTerrain:C}=require('./route-branch.js'),{createWinterBranchNetwork:B}=require('./branch-network.js');
// Nonrenderable analytic metadata fixture; not substitute in-game assets or owner coordinates.
const cfg={sourceHeight:(x,z)=>0.2+0.08*Math.sin(x*.1),sourceNormal:(x,z)=>[-0.008*Math.cos(x*.1),1,0],sourceRoad:z=>0,gateZ:0,left:-22,rightOpen:22,dx:.35};
let base=C(cfg),asset={layout(c){return [{id:String(c)+'-outer',solid:{min:[-19,0,4],max:[-12,4,17]}}];}},old={height:base.height},branches=B(base,old,asset),core=C({...cfg,groundAdjust:(c,o,x,y)=>branches.adjust(c,o,x,y),roadCoord:branches.material});
let loops=0,points=0,seams=0,sourceSamples=0,travel=0;for(const c of [1n,3n,5n,7n,11n,100000000000000000000003n]){
 let b=branches.layout(c);assert.deepEqual(branches.describe(c),branches.describe(c+1n));
 if(!b)continue;loops++;assert(branches.clear(b,branches.solids(c)));assert.equal(branches.off(b,b.a),0);assert.equal(branches.off(b,b.b),0);
 for(let i=0;i<=30;i++){let d=b.a+(b.b-b.a)*i/30,q=base.canonical(c,d),x=branches.position(b,d);assert(Math.abs(core.contact(q.c,q.o,x)-branches.sample(b,d,x))<2e-5);points++;}
 for(let k of [c,c+1n]){let a=core.makeChunk(k),z=core.makeChunk(k+1n),r=base.makeChunk(k);
  for(let i=0;i<core.cols;i++){let j=(core.ROWS*core.cols+i)*8;for(let k of [0,1,3,4,5,6])assert.equal(a.verts[j+k],z.verts[i*8+k]);seams++;}
  for(let i=0;i<a.verts.length;i+=8)if(Math.abs(r.verts[i+6])<=2.8){assert.equal(a.verts[i+1],r.verts[i+1]);sourceSamples++;}
 }
 const a=base.canonical(c,b.a-.6),p={...a,lane:0};assert(!branches.choose(p,-b.side,1));branches.move(core,p,.1,b.side*.01);assert(p.branch);for(let i=0;i<115;i++){branches.move(core,p,.5,0);assert(core.cache.size<=7&&branches.cache.size<=6);travel++;}
 assert(!p.branch);
}
assert(loops>=4);
const blocked={layout(c){return [{id:'all',solid:{min:[-50,0,0],max:[50,4,base.LEN]}}];}},no=B(base,old,blocked);assert.equal(no.layout(1n),null);assert.equal(no.adjust(1n,10,6,9),9);assert.equal(no.material(1n,10,6,2),4);
assert.throws(()=>C({...cfg,dx:-.5}));console.log(JSON.stringify({loops,points,seams,sourceSamples,travel,negativeControls:4,scope:'generic analytic metadata only; actual owner native receipts remain private'}));
