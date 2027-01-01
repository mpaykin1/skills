const assert=require('node:assert/strict'),T=require(process.env.THREE_MODULE||'three');require('./relief.js');
const e={id:'generic-test',type:'vault',width:3.5,rise:0,landing:1.8,length:13.6},mat=new T.MeshStandardMaterial({map:new T.Texture()});
function base(){const group=new T.Group(),boxes=[];for(const z of [1.8,4.3,6.7,9.3,11.8])for(const side of [-1,1]){const w=.23,h=2.3,d=.34,m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(side*(e.width/2-.12),h/2,z);group.add(m);boxes.push({role:'wall',mesh:m,w,h,d,dynamic:false})}return {group,boxes};}
const b=base(),orig=b.group.children.slice();
function run(){const l=META_CONNECTOR_RELIEF_R1.layer(T,e,b),g=l.mesh.geometry,p=g.attributes.position;assert.equal(l.stats.parts,30);assert.equal(l.mesh.material.map,mat.map);let min=Infinity;for(let i=0;i<p.count;i++)min=Math.min(min,Math.abs(p.getX(i))-l.stats.playerEnvelope);assert.ok(min>=.00799);for(const q of l.parts)assert.ok(![0,1,8,9].includes(q.wall));const a=Buffer.from(p.array.buffer).toString('base64');let gd=0,md=0;g.addEventListener('dispose',()=>gd++);l.mesh.material.addEventListener('dispose',()=>md++);l.dispose();assert.deepEqual(b.group.children,orig);assert.equal(gd,1);assert.equal(md,1);return a}
assert.equal(run(),run());
let reject=0;for(const v of [{...e,type:'bridge'},{...e,rise:3},{...e,landing:20}]){assert.throws(()=>META_CONNECTOR_RELIEF_R1.layer(T,v,b));reject++}
assert.throws(()=>META_CONNECTOR_RELIEF_R1.layer(T,e,{group:new T.Group(),boxes:[]}));reject++;assert.deepEqual(b.group.children,orig);
console.log(JSON.stringify({parts:30,deterministic:true,endpointExcluded:true,sourceMaterialMapPreserved:true,sourceChildrenExact:true,disposed:true,rejects:reject}))
