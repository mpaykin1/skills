import assert from 'node:assert/strict';
import {buildConnectedRibbon,transferSourceTriangles,encodeDeltaPlanes,decodeDeltaPlanes,auditRoute,verticalRayY,InspectionClock,railSampler} from './connected-world.mjs';
const tests=[];function ok(name,f){f();tests.push(name);}
const plane=[
 [[-4,0,0],[-4,0,4],[4,0,4]],
 [[-4,0,0],[4,0,4],[4,0,0]]
];
const donor=[ [[-2,0,14],[-2,0,18],[2,0,18]], [[-2,0,14],[2,0,18],[2,0,14]] ];
const args={curves:[[[0,4],[0,6],[-2,8],[-2,10]], [[-2,10],[-2,12],[0,12],[0,14]]],steps:[8,8],
 startEdge:Array.from({length:9},(_,i)=>[-4+i,0,4]),endEdge:[[-2,0,14],[2,0,14]],
 halfWidth:t=>4-2*t,roadHalfWidth:()=>1.5,profile:({off,lane,u})=>Math.max(0,Math.abs(off)-lane)*.1*Math.sin(u*Math.PI),
 material:({off,lane,skirt})=>skirt?3:Math.abs(off)<=lane?1:2,skirt:(p,u)=>[p[0],p[1]-.5,p[2]]};
let r;
ok('exact input edge rows and exact donor segment endpoints',()=>{r=buildConnectedRibbon(args);assert.deepEqual(r.rows[0].map(q=>q.p),args.startEdge);assert.deepEqual(r.rows.at(-1)[0].p,args.endEdge[0]);assert.deepEqual(r.rows.at(-1).at(-1).p,args.endEdge[1]);assert.equal(r.topTriangleCount,256);assert.ok(r.routeLength>10);});
ok('source surfaces generate complete finite corner tuples',()=>{assert.equal(r.corners.length%21,0);assert.ok(r.corners.every(Number.isFinite));for(let k=0;k<r.topTriangleCount*21;k+=7)assert.ok(r.corners[k+4]>=0);});
ok('route on real top triangles and source seam, no blockers',()=>{const q=auditRoute({center:r.centers,groups:[{id:'base',triangles:plane},{id:'link',triangles:r.faces},{id:'donor',triangles:donor}],intended:id=>id==='link'||id==='base'||id==='donor',offsets:[-.2,0,.2]});assert.ok(q.pass,JSON.stringify(q.failed));assert.equal(q.sampleCount,51);});
ok('blocked physical route detected (actual overhead triangle)',()=>{const t=[[-4,1,9],[-4,1,11],[4,1,11]],q=auditRoute({center:r.centers,groups:[{id:'link',triangles:r.faces},{id:'blocker',triangles:[t]}],intended:id=>id==='link',offsets:[0]});assert.ok(!q.pass&&q.failed.some(v=>v.blockers.length));});
ok('missing route support fails closed',()=>{const q=auditRoute({center:r.centers,groups:[],intended:()=>false,offsets:[0]});assert.ok(!q.pass);});
ok('degenerate vertical triangle skipped',()=>assert.equal(verticalRayY(0,0,[[0,0,0],[0,1,0],[0,2,0]]),null));
ok('deterministic identical corner streams',()=>assert.deepEqual(buildConnectedRibbon(args).corners,r.corners));
ok('reject disconnected route control points',()=>assert.throws(()=>buildConnectedRibbon({...args,curves:[args.curves[0],[[99,99],...args.curves[1].slice(1)]]})));
ok('source triangle identity transform preserves float bits',()=>{const x=r.corners.slice(0,21);assert.deepEqual(transferSourceTriangles(x,{origin:[0,0,0],destination:[0,0,0]}),x);});
ok('source transfer preserves complete triangle normal length and material map',()=>{const x=r.corners.slice(0,21),y=transferSourceTriangles(x,{origin:[0,0,0],destination:[2,3,4],yaw:Math.PI/2,scale:1.2,materialMap:m=>m+100});assert.equal(y.length,x.length);for(let i=0;i<3;i++)assert.ok(Math.abs(Math.hypot(...y.slice(i*7+3,i*7+6))-Math.hypot(...x.slice(i*7+3,i*7+6)))<1e-6);assert.equal(y[6],x[6]+100);});
ok('reject partial triangle selection or range',()=>{const x=r.corners.slice(0,21);x[6]=1;x[13]=2;assert.throws(()=>transferSourceTriangles(x,{origin:[0,0,0],destination:[0,0,0],select:m=>m===1}));assert.throws(()=>transferSourceTriangles(x,{first:1,count:2,origin:[0,0,0],destination:[0,0,0]}));});
ok('byte-plane delta exact reversible for several record sizes',()=>{for(const s of [1,3,4,10,28]){const a=Uint8Array.from({length:s*97},(_,i)=>(i*i*17+i*5)&255);assert.deepEqual(decodeDeltaPlanes(encodeDeltaPlanes(a,s),s),a);}assert.throws(()=>decodeDeltaPlanes(new Uint8Array(11),10));});
ok('physical rail continuous and endpoints exact',()=>{const q=railSampler([[0,0,0],[0,0,4],[0,0,4],[3,0,4]]);assert.equal(q.length,7);assert.deepEqual(q.at(0),[0,0,0]);assert.deepEqual(q.at(7),[3,0,4]);assert.ok(Math.hypot(...q.at(4.0001).map((v,i)=>v-q.at(3.9999)[i]))<.0002);});
ok('exact inspection clock freeze and return then resume',()=>{const c=new InspectionClock();c.step(0);c.step(50);const snap={camera:[1,2,3],time:50,travel:4};c.begin({position:[1,0,2],distance:2},snap);assert.deepEqual(c.step(80),{time:50,delta:0});assert.deepEqual(c.step(1000),{time:50,delta:0});assert.deepEqual(c.release(),snap);assert.deepEqual(c.step(1020),{time:50,delta:0});assert.deepEqual(c.step(1030),{time:60,delta:10});assert.throws(()=>c.begin({position:[0,0,0],distance:0},snap));});
console.log(JSON.stringify({status:'PASS',syntheticOnly:true,tests:tests.length,cases:tests},null,2));
