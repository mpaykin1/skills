"""Generate combined diagnostic source test without altering prior C15/C30 tests."""
from pathlib import Path
p=Path.cwd();src=(p/'audit-quay-remnants-tail.part').read_text()
src=src.replace("import {installQuayRemnants} from './quay-remnants-source.mjs';","import {installQuayRemnants} from './quay-remnants-source.mjs';\nimport {installCapitalProfiles} from './capital-profile-source.mjs';")
a="const c10=installIntradosDepthSource(T,root,{enabled:true});"
b=a+"""
const capital=installCapitalProfiles(T,root,{enabled:false}),capMesh=new Set(capital.chosen.map(q=>q.o));
function capMark(){const h=crypto.createHash('sha256');for(const q of capital.chosen){for(const[k,a]of Object.entries(q.o.geometry.attributes)){h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}const ix=q.o.geometry.index;h.update(Buffer.from(ix.array.buffer,ix.array.byteOffset,ix.array.byteLength));}return h.digest('hex');}
"""
assert src.count(a)==1;src=src.replace(a,b)
a="if(!o.isMesh||o.parent===skip)return;";assert src.count(a)==1;src=src.replace(a,"if(!o.isMesh||o.parent===skip||capMesh.has(o))return;")
a="const pre=mark(),ctrl=installQuayRemnants(T,root,{addProp,colliders,enabled:false});\nconst off=mark(ctrl.group);ctrl.mode(true);const on=mark(ctrl.group);ctrl.mode(false);const back0=mark(ctrl.group);ctrl.mode(true);const reon=mark(ctrl.group);"
b="""const pre=mark(),capOff=capMark();capital.mode(true);const capOn=capMark(),ctrl=installQuayRemnants(T,root,{addProp,colliders,enabled:false});
function quayMark(){const h=crypto.createHash('sha256');for(const o of ctrl.parts){for(const[k,a]of Object.entries(o.geometry.attributes)){h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}const ix=o.geometry.index;h.update(Buffer.from(ix.array.buffer,ix.array.byteOffset,ix.array.byteLength));}return h.digest('hex');}
const dryShape=quayMark(),independent=[];function pair(a,b){capital.mode(a);ctrl.mode(b);root.updateMatrixWorld(true);const z={cap:a,quay:b,capGeometry:capMark(),quayGeometry:quayMark(),quayVisible:ctrl.group.visible,quayColliders:colliders.filter(x=>ctrl.parts.includes(x)).length};independent.push(z);if(z.capGeometry!==(a?capOn:capOff)||z.quayGeometry!==dryShape||z.quayVisible!==b||z.quayColliders!==(b?2:0))throw Error('combined independent mode failure');}
pair(false,false);const off=mark(ctrl.group);pair(true,false);pair(false,true);pair(true,true);const on=mark(ctrl.group);pair(false,false);const back0=mark(ctrl.group);pair(true,true);const reon=mark(ctrl.group);
if(capOff===capOn)throw Error('actual C15 geometry never changed in combined fixture');
const C15=[],cross=[];const V0=(g,i)=>V().fromBufferAttribute(g.attributes.position,i);
for(const q of capital.chosen){const g=q.dst,ix=g.index.array,weld=new Map(),verts=[],faces=[];for(let i=0;i<ix.length;i+=3){const f=[];for(let k=0;k<3;k++){const p=V0(g,ix[i+k]),key=p.toArray().map(x=>Math.round(x*1e5)).join(',');if(!weld.has(key)){weld.set(key,verts.length);verts.push(p.toArray());}f.push(weld.get(key));}faces.push(f);}C15.push({owner:q.r.owner,ordinal:q.r.ordinal,verts,faces});
const b=new T.Box3().setFromObject(q.o,true);for(const o of ctrl.parts){const p=new T.Box3().setFromObject(o,true),gaps=['x','y','z'].map(k=>Math.max(b.min[k]-p.max[k],p.min[k]-b.max[k],0));if(!gaps.some(x=>x>0))throw Error('combined actual C15/C30 possible cross intersection');cross.push({cap:q.r.owner,quay:o.name,minGapM:Math.hypot(...gaps),axisGaps:gaps});}}
const priorC15=JSON.parse(fs.readFileSync('/tmp/c15-profile-exact-instances.json'));if(JSON.stringify(C15)!==JSON.stringify(priorC15))throw Error('combined C15 actual shape changed');
"""
assert src.count(a)==1;src=src.replace(a,b)
a="fs.writeFileSync('/tmp/c30-quay-shapes.json',JSON.stringify(shapes));"
b="""const priorC30=JSON.parse(fs.readFileSync('/tmp/c30-quay-shapes.json'));if(JSON.stringify(shapes)!==JSON.stringify(priorC30))throw Error('combined C30 actual shape changed');
const compatibility={independentModes:independent,actualC15ShapeExact:true,actualC30ShapeExact:true,capTriangles:C15.reduce((n,q)=>n+q.faces.length,0),quayTriangles:shapes.reduce((n,q)=>n+q.faces.length,0),crossPairs:cross,minCrossSeparationM:Math.min(...cross.map(q=>q.minGapM)),protectedCount:pre.meshes,scope:'actual independent source toggle, precise world AABB cross-pair separation and exact previously Blender-validated selected mesh vertices/indices'};
fs.writeFileSync('/tmp/C15-C30-compatibility.json',JSON.stringify(compatibility,null,2));
"""
assert src.count(a)==1;src=src.replace(a,b)
src=src.replace("'/tmp/c30-quay-geometry.json'","'/tmp/C15-C30-geometry.json'")
a="ctrl.mode(false);const b=gather('OFF');ctrl.mode(true);const a=gather('ON');";assert src.count(a)==1;src=src.replace(a,"pair(false,false);const b=gather('BOTH_OFF');pair(true,true);const a=gather('BOTH_ON');")
src=src.replace("'/tmp/c30-quay-protected.json'","'/tmp/C15-C30-protected.json'").replace("const evidence={status:'CPU_SCOPED_ONLY',","const evidence={status:'CPU_COMBINED_SCOPED_ONLY',compatibility,")
base=(p/'test-current-combined.mjs').read_text().split("const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))")[0]
(p/'test-c15-c30-combined.mjs').write_text(base+src)
Path('/tmp/C15-C30-audit-tail.part').write_text(src)
