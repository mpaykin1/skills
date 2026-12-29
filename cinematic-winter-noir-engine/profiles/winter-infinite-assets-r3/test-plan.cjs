const assert=require('node:assert/strict'),{createDecoratedWinterTerrain}=require('./route-decorated.js'),{createWinterAssetPlanner}=require('./asset-plan.js');
// Analytic terrain + bounding/contact metadata ONLY. No renderable stand-in model or artwork is generated.
const V=(x,z)=>.1*Math.sin(x*.2)*Math.cos(z*.1),N=(x,z)=>{let a=[V(x-.05,z)-V(x+.05,z),.1,V(x,z-.05)-V(x,z+.05)],n=Math.hypot(...a);return a.map(v=>v/n)},C=z=>.2*Math.sin(z*.2);
const cfg={sourceHeight:V,sourceNormal:N,sourceRoad:C,gateZ:0,left:-22,rightOpen:22,dx:.35};
const B=(min,max)=>({min,max});
const protos=[
{name:'synthetic-lamp-bounds',kind:'lamp',box:B([-.25,-.05,-.25],[.76,4.5,.25]),support:B([-.25,-.05,-.25],[.25,.10,.25]),emitter:[.60,4.25,0]},
{name:'synthetic-tree-bounds',kind:'tree',box:B([-1.1,-.001,-1.1],[1.1,5,1.1]),support:B([-.12,-.001,-.12],[.12,.5,.12])},
{name:'synthetic-house-bounds',kind:'house',box:B([-3,-.5,-7],[3.6,11,7]),support:B([-3,-.5,-7],[3,0,7]),outerBaseY:-.35}];
const base=createDecoratedWinterTerrain(cfg),plan=createWinterAssetPlanner(base,protos),core=createDecoratedWinterTerrain({...cfg,groundAdjust:plan.adjust});
let counts={lamp:0,tree:0,house:0},seams=0,contacts=0,pairs=0,road=0;for(let i of [...Array.from({length:12},(_,i)=>BigInt(i)),63n,64n,10000000000003n]){
 let a=core.makeChunk(i),b=core.makeChunk(i+1n),prev=base.makeChunk(i),o=plan.layout(i);
 for(let [k,p] of o.entries()){counts[p.proto.kind]++;assert(plan.clear(i,p.solid,3.7));for(let q of o.slice(k+1)){assert(!plan.overlaps(p.solid,q.solid,.18));pairs++;}
 let bb=plan.bounds(p,'support');for(let x of [bb.min[0],bb.max[0]])for(let z of [bb.min[2],bb.max[2]]){assert(Math.abs(core.contact(i,z,x)-p.pad.target)<2e-6);contacts++;}
 if(p.proto.kind==='house'){assert(bb.min[1]<p.pad.target&&bb.max[1]>p.pad.target);}
 }
 for(let k=0;k<core.cols;k++){let left=(core.ROWS*core.cols+k)*8,right=k*8;for(let j of [0,1,3,4,5,6])assert.equal(a.verts[left+j],b.verts[right+j]);seams++;}
 for(let k=0;k<a.verts.length;k+=8)if(Math.abs(a.verts[k+6])<=2.8){assert.equal(a.verts[k+1],prev.verts[k+1]);road++;}
 assert(core.resident(i).length<=7&&plan.boxes.size<=9);
}
assert(counts.lamp&&counts.tree&&counts.house);assert.throws(()=>createWinterAssetPlanner(base,[]));console.log(JSON.stringify({counts,seams,contacts,pairs,roadSamples:road,negativeControls:1,scope:'synthetic metadata checks only; no rendered artwork'}));
