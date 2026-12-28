'use strict';
const assert=require('node:assert/strict'),T=require('three'),{ExtendedTriangle}=require('three-mesh-bvh'),{triangleContactWitness:witness,withinAnyJoint:inside}=require('./triangle-contact-witness.cjs');
const v=p=>new T.Vector3(...p),tri=ps=>new ExtendedTriangle(...ps.map(v)),shift=(ps,d)=>ps.map(p=>p.map((x,i)=>x+d[i]));
const line=new T.Line3();
const A=[[0,0,0],[2,0,0],[0,2,0]],B=[[.5,.5,0],[2,.5,0],[.5,2,0]],at=[12,8,-7];
const a=tri(shift(A,at)),b=tri(shift(B,at));
assert(a.intersectsTriangle(b,line,true));assert(line.start.equals(v([0,0,0]))&&line.end.equals(v([0,0,0])),'actual upstream 0.8.3 origin witness reproduced');
let q=witness(a,b);assert(q.coplanar&&q.kind==='polygon'&&q.points.length>=3);
assert(inside(q,[{p:v([13,9,-7]),r:1}]),'translated overlap within real joint');
assert(!inside(q,[{p:v([0,0,0]),r:.1}]),'origin placeholder could falsely accept distant overlap but true witness rejects');
assert(!inside(q,[{p:v([12.5,8.5,-7]),r:.3}]),'all polygon vertices must fit joint, not merely first endpoint');
let n=witness(tri(A),tri([[3,3,0],[4,3,0],[3,4,0]]));assert.equal(n.kind,'none');assert(!tri(A).intersectsTriangle(tri([[3,3,0],[4,3,0],[3,4,0]]),line,true));
for(const d of [[-10,20,30],[1e6,-1e6,1e6],[-1e5,1e5,-1e5]]){let x=witness(tri(shift(A,d)),tri(shift(B,d)));assert(x.coplanar&&x.kind==='polygon');assert(Math.abs(x.area-q.area)<1e-7);}
const transpose=ps=>ps.map(([x,y,z])=>[z,x,y]);q=witness(tri(transpose(A)),tri(transpose(B)));assert(q.coplanar&&q.kind==='polygon'&&q.points.every(x=>Math.abs(x.x)<1e-9));
const c=tri([[.5,0,-1],[.5,0,1],[.5,2,0]]),x=witness(tri(A),c);assert(tri(A).intersectsTriangle(c,line,true));assert(!x.coplanar&&x.kind==='segment');assert(x.points.every(p=>Math.abs(p.x-.5)<1e-8&&Math.abs(p.z)<1e-8));assert(Math.abs(x.points[0].distanceTo(x.points[1])-1.5)<1e-8);
assert.equal(witness(tri(A),tri([[0,0,1],[2,0,1],[0,2,1]])).kind,'none');
assert.equal(witness(tri(A),tri([[0,0,0],[.2,0,0],[1,0,0]])).kind,'unresolved');
let origin=witness(tri(A),tri([[0,0,0],[-1,0,-1],[-1,0,1]]));assert(origin.kind==='point'&&origin.points[0].distanceTo(v([0,0,0]))<1e-8&&!origin.coplanar);
console.log(JSON.stringify({upstreamPackage:'0.8.3 actual ExtendedTriangle origin reproduced',tests:'translated contained/distant/mixed, disjoint, +/-large translation, axis, noncoplanar true segment, separated planes, degeneracy HOLD, legitimate origin',passed:11}));
