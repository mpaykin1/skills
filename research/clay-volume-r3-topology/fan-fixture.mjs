import fs from 'node:fs';import assert from 'node:assert/strict';import{splitNonmanifold}from'./fan-split.mjs';import{separatedFans}from'./spatial-split.mjs';
let P=new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1,0,-1,0,0,0,-1]),I=[];
let v=k=>[P[k*3],P[k*3+1],P[k*3+2]],sub=(a,b)=>a.map((x,k)=>x-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((z,x,k)=>z+x*b[k],0);
for(let t of [[0,1,2,3],[0,1,4,5]])for(let i=0;i<4;i++){let q=t.filter((_,j)=>j!==i),n=cross(sub(v(q[1]),v(q[0])),sub(v(q[2]),v(q[0])));if(dot(n,sub(v(t[i]),v(q[0])))>0)[q[1],q[2]]=[q[2],q[1]];I.push(...q)}
I=Uint32Array.from(I);let q;
for(let m of [0,1]){let r=splitNonmanifold(P,I,m);if(!r.bad){q=separatedFans(P,I,m,.0002,0);break}}
assert(q&&q.edgesBefore===1&&q.bad===0&&q.source.length===8&&q.maxShift<=.000201);assert.deepEqual(Array.from(q.indices,x=>q.source[x]),Array.from(I));
assert.throws(()=>splitNonmanifold(P,I.subarray(0,I.length-3)));assert.throws(()=>splitNonmanifold(P,new Uint32Array([0,0,1])));
fs.writeFileSync('fan-fixture.json',JSON.stringify({positive:'two oriented tetrahedra sharing a single 4-incident edge: separated as two closed fans',edgeBefore:q.edgesBefore,edgeAfter:q.bad,maxShift:q.maxShift,negative:['boundary edge','degenerate face']},null,2));console.log('fixture pass')
