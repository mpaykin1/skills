'use strict';
const assert=require('node:assert/strict'),path=require('node:path');if(process.argv.length!==5)throw Error('usage: node test.cjs transit.js transit-art-r2.js three.cjs');const [T,A,THREE]=process.argv.slice(2).map(x=>require(path.resolve(x)));const S=require('./shaft.js');
(async()=>{
assert.equal(THREE.REVISION,'160');
const roles=new Map();function factory(r,e){const k=r+':'+e.type;if(!roles.has(k))roles.set(k,new THREE.MeshStandardMaterial({color:0x999999}));return roles.get(k)}
function boxUV(q,w,h,d){const uv=q.attributes.uv,s=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let j=0;j<6;j++)for(let i=0;i<4;i++){let k=j*4+i;uv.setXY(k,uv.getX(k)*s[j][0]/1.42,uv.getY(k)*s[j][1]/1.42)}return q}
let rows=[],tests=0,movingChecks=0;
function test(e){const b=T.createMeshes(THREE,e,factory),a=A.addLiftArt(THREE,e,b,{boxUV});const s=S.addShaft(THREE,e,b,{factory,applyBoxUV:boxUV});
 assert.equal(s.stats.textureAdditions,0);assert(s.stats.draws<=4&&s.stats.lights===2)
 assert(s.root.children.filter(x=>x.isMesh).every(x=>[...roles.values()].includes(x.material)))
 for(const v of [0,.25,.5,.75,1]){let y=e.rise*v;a.update({platformY:y});b.group.updateMatrixWorld(true);for(const m of a.parts.filter(q=>q.group!=='static')){const mb=m.box.clone().applyMatrix4(a.groups[m.group].matrixWorld);for(const q of s.parts){assert(!mb.intersectsBox(q.box),[e.id,m.group,m.label,q.label]);movingChecks++}}for(let z=e.landing;z<=e.landing+e.run+.001;z+=e.run/12)for(const x of [-e.width/2+.56,0,e.width/2-.56]) {
  const body=new THREE.Box3(new THREE.Vector3(x-.28,y,z-.28),new THREE.Vector3(x+.28,y+1.95,z+.28));
  for(const q of s.parts){assert(!body.intersectsBox(q.box),[e.id,'swept player',q.label,body.min.toArray(),q.box.min.toArray()]);tests++}
 }}
 for(const [lo,hi,y] of [[0,e.landing,0],[e.landing+e.run,e.length,e.rise]])for(let z=lo;z<=hi+.0001;z+=(hi-lo)/10)for(const x of [-e.width/2+.56,0,e.width/2-.56]){
  const body=new THREE.Box3(new THREE.Vector3(x-.28,y,z-.28),new THREE.Vector3(x+.28,y+1.95,z+.28));
  for(const q of s.parts){assert(!body.intersectsBox(q.box),[e.id,'landing player',q.label]);tests++}
 }
 for(const mesh of s.root.children.filter(x=>x.isMesh)){const g=mesh.geometry;assert(g.attributes.position.count===g.attributes.normal.count&&g.attributes.position.count===g.attributes.uv.count);assert([...g.attributes.uv.array].every(Number.isFinite));assert(g.index.array.every(i=>i<g.attributes.position.count));}
 s.setEnabled(false);assert(!s.root.visible);s.setEnabled(true);assert(s.root.visible);
 const prev=b.group.children.length;s.dispose();assert.equal(b.group.children.length,prev-1);a.dispose();b.dispose();rows.push({rise:e.rise,width:e.width,parts:s.stats.parts,draws:s.stats.draws,triangles:s.stats.triangles,bytes:s.stats.bytes});
}
let seen=new Set();for(let i=0;i<90;i++){const e=T.edge(T.tile(i,i*2,-i),'y',1,'synthetic-shaft');if(e.type==='lift'&&!seen.has(e.rise+':'+e.width)){seen.add(e.rise+':'+e.width);test(e)}}
console.log(JSON.stringify({status:'PASS_SHAFT_CLEARANCE_CPU',fixtures:rows.length,checks:tests,movingChecks,ranges:{draws:[Math.min(...rows.map(r=>r.draws)),Math.max(...rows.map(r=>r.draws))],tris:[Math.min(...rows.map(r=>r.triangles)),Math.max(...rows.map(r=>r.triangles))]},rows},null,2))
})().catch(e=>{console.error(e);process.exit(1)})
