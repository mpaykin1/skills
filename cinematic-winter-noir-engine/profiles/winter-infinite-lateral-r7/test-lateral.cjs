const assert=require('node:assert/strict'),path=require('path'),{createWinterLateralNetwork:B}=require('./lateral-network.js'),{createWinterLateralTerrain:T,createWinterLateralAssets:A}=require('./lateral-terrain.js'),{createWinterLateralResident:R}=require('./lateral-resident.js');
const r6=process.env.R6_CORE_DIR||path.resolve(__dirname,'../winter-infinite-branch-r6'),r3=process.env.R3_CORE_DIR||path.resolve(__dirname,'../winter-infinite-assets-r3');
const {createBranchWinterTerrain:C}=require(path.join(r6,'route-branch.js')),{createWinterBranchNetwork:BR}=require(path.join(r6,'branch-network.js')),{createWinterAssetPlanner:P}=require(path.join(r3,'asset-plan.js'));
// Analytic, non-renderable metadata fixture. No copied owner coordinates, models or artwork.
const H=(x,z)=>.42+.06*Math.sin(x*.15)*Math.sin(z*.1),cfg={sourceHeight:H,sourceNormal:()=>[0,1,0],sourceRoad:()=>0,gateZ:0,left:-20,rightOpen:20,dx:.28};
const raw=C(cfg),base={...raw,profile:(c,o)=>({center:.35*Math.sin(Number(c%23n)*.4+o/28),elev:.5}),height:(c,o,x)=>H(x,Number(c%23n)*28+o)},box=(min,max)=>({min,max});
const protos=[{name:'analytic-lamp-bounds',kind:'lamp',box:box([-.25,-.04,-.25],[.76,4.5,.25]),support:box([-.25,-.04,-.25],[.25,.08,.25]),emitter:[.6,4.25,0]},{name:'analytic-tree-bounds',kind:'tree',box:box([-.85,-.001,-.85],[.9,5,.9]),support:box([-.12,-.001,-.12],[.12,.5,.12])},{name:'analytic-house-bounds',kind:'house',box:box([-2.5,-.5,-7],[3,11,7]),support:box([-2.5,-.5,-7],[2.5,0,7]),outerBaseY:-.35}];
const p=P(base,protos),old={...p,layout:()=>[]},br=BR(base,{height:base.height},old),h={height:(c,o,x)=>br.adjust(c,o,x,base.height(c,o,x))},lat=B(base,h,old,br,br.material,{firstLateralChunk:11n}),assets=A(base,lat,old,protos),side=T(base,lat,assets.adjust);
let q=null;for(let c of [11n,17n,23n,29n]){q=lat.layout(c);if(q)break;}assert(q,'analytic fixture must accept at least one lateral loop');assert.equal(lat.layout(q.start+1n).id,q.id);assert(q.far>=14&&q.maxGrade<=.19);assert.equal(lat.layout(1n),null);
const sign=BigInt(q.side);let contacts=0,seams=0,assetSupports=0,donors=0,actualFar=0;
for(let i=0;i<=300;i++){let d=q.a+(q.b-q.a)*i/300,a=base.canonical(q.start,d),x=lat.pos(q,d),tx=lat.tileX(x);if(tx!==0n){let y=side.contact(a.c,a.o,tx,x);assert(Math.abs(y-lat.sample(q,a.c,a.o,x))<2e-5);contacts++;actualFar=Math.max(actualFar,q.side>0?x-lat.RIGHT:lat.LEFT-x);}}
assert(actualFar>=lat.TILE);
for(let c of [q.start+1n,q.start+2n,q.start+3n]){let a=side.makeChunk(c,sign),b=side.makeChunk(c,sign*2n),n=side.makeChunk(c+1n,sign);
 for(let r=0;r<=side.rows;r++){let u=(r*side.cols+(sign>0n?side.cols-1:0))*8,v=(r*side.cols+(sign>0n?0:side.cols-1))*8;for(let k of [0,1,2,3,4,5,6,7])assert.equal(a.verts[u+k],b.verts[v+k]);seams++;}
 for(let i=0;i<side.cols;i++){let u=(side.rows*side.cols+i)*8,v=i*8;for(let k of [0,1,3,4,5,6])assert.equal(a.verts[u+k],n.verts[v+k]);seams++;}
 for(let tx of [sign,sign*2n])for(let p of assets.layout(c,tx)){donors++;let b=assets.bounds(p,'support');for(let x of [b.min[0],b.max[0]])for(let o of [b.min[2],b.max[2]]){assert(Math.abs(side.contact(c,o,tx,x)-p.pad.target)<2e-6);assetSupports++;}}
}
assert(donors>0);assert.throws(()=>B(base,h,old,br,br.material,{firstLateralChunk:0n}));assert.throws(()=>side.makeChunk(q.start,0n));assert.throws(()=>R(raw,side,lat,{byteBudget:0}));
console.log(JSON.stringify({route:true,contacts,seams,donorBounds:donors,assetSupports,actualFar,negativeControls:3,scope:'analytic source-independent topology and source-bound metadata checks only'}));
