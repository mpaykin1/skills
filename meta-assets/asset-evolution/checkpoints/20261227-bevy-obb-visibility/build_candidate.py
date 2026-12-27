import re,pathlib,gzip,json,hashlib
from decode import encode,decode
p=pathlib.Path('.')
src=(p/'Violet6-Visibility-Candidate.script2.js').read_text()
s=src
def edit(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b)
module=(p/'bevy-obb.mjs').read_text().replace('export {bevyObbKeep,bevyObbCompact};','')
edit('// Static opaque Three.js instance compaction; opt-in semantic tag required.',module+'\n// Static opaque Three.js instance compaction; opt-in semantic tag required.')
edit('const batches=[], vp=new THREE.Matrix4(), world=new THREE.Matrix4(), local=new THREE.Matrix4(), c=new THREE.Vector3();','const batches=[], vp=new THREE.Matrix4(), world=new THREE.Matrix4(), local=new THREE.Matrix4(), c=new THREE.Vector3(), oc=new THREE.Vector3();let mode="obb", lastPlanes=null;')
edit('mesh.geometry.computeBoundingSphere();\n    const sphere=mesh.geometry.boundingSphere;', 'mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox();\n    const sphere=mesh.geometry.boundingSphere,box=mesh.geometry.boundingBox;\n    if(!box||box.isEmpty()||!box.min.toArray().concat(box.max.toArray()).every(Number.isFinite))return false;\n    const boxCenter=box.getCenter(new THREE.Vector3()),half=box.getSize(new THREE.Vector3()).multiplyScalar(.5);')
edit('bounds:new Float32Array(count*4),ids:', 'bounds:new Float32Array(count*4),obb:new Float64Array(count*12),boxCenter,half,box,ids:')
edit('b.bounds.set([c.x,c.y,c.z,s.radius*scale],i*4);','b.bounds.set([c.x,c.y,c.z,s.radius*scale],i*4);\n      oc.copy(b.boxCenter).applyMatrix4(world);let h=b.half;\n      b.obb.set([oc.x,oc.y,oc.z,a[0]*h.x,a[1]*h.x,a[2]*h.x,a[4]*h.y,a[5]*h.y,a[6]*h.y,a[8]*h.z,a[9]*h.z,a[10]*h.z],i*12);')
edit('const p=frustumPlanes(vp.elements);\n      for(const b of batches){if(!b.mesh.visible)continue;refresh(b);const ids=cpuVisible(b.bounds,p,{out:b.ids});apply(b,ids,ids.length);}','const p=frustumPlanes(vp.elements);lastPlanes=p;\n      for(const b of batches){if(!b.mesh.visible)continue;refresh(b);let ids=cpuVisible(b.bounds,p,{out:b.ids});b.sphereN=ids.length;if(mode==="obb")ids=bevyObbCompact(ids,b.obb,p);apply(b,ids,ids.length);}')
edit('return {enabled,batches:batches.length,original:', 'return {enabled,mode,sphereSubmitted:batches.reduce((s,b)=>s+(b.sphereN??b.count),0),batches:batches.length,original:')
edit('b.bounds.byteLength+b.ids.byteLength+b.last.byteLength','b.bounds.byteLength+b.obb.byteLength+b.ids.byteLength+b.last.byteLength')
edit('return {add,update,setEnabled,stats,dispose};', '''function setMode(v){if(!["off","sphere","obb"].includes(v))throw Error("visibility mode");mode=v;setEnabled(v!=="off");}
  // Native QA only; exact original matrices and local boxes for independent corner proof.
  function evidence(){return {mode,planes:lastPlanes&&Array.from(lastPlanes),batches:batches.map(b=>({id:b.mesh.id,visible:b.mesh.visible,box:[...b.box.min.toArray(),...b.box.max.toArray()],parent:Array.from(b.mesh.matrixWorld.elements),matrices:Array.from(b.fullM.array),bounds:Array.from(b.bounds),obb:Array.from(b.obb),active:Array.from(b.last.subarray(0,b.lastN)),count:b.count,triangles:(b.mesh.geometry.index?.count||b.mesh.geometry.attributes.position.count)/3}))};}
  return {add,update,setEnabled,setMode,stats,dispose,evidence};''')
edit('D.metaVisibilityControl=v=>{METAVisibility.setEnabled(v);draw(phase);return METAVisibility.stats()};','D.metaVisibilityControl=v=>{METAVisibility.setEnabled(v);draw(phase);return METAVisibility.stats()};D.metaVisibilityMode=v=>{METAVisibility.setMode(v);draw(phase);return METAVisibility.stats()};D.metaVisibilityEvidence=()=>METAVisibility.evidence();')
(p/'candidate.script2.js').write_text(s)
h=(p/'Violet6-Visibility-Candidate.html').read_text()
m=list(re.finditer(r'globalScript\("([^"]*)"\);',h));assert len(m)==3
q=m[-1]
packed=encode(gzip.compress(s.encode(),compresslevel=9,mtime=0));assert gzip.decompress(decode(packed))==s.encode()
out=h[:q.start(1)]+packed+h[q.end(1):]
(p/'Violet7-Bevy-OBB-Candidate.html').write_text(out)
print('delta HTML bytes',len(out.encode())-len(h.encode()),'main source bytes',len(s.encode())-len(src.encode()),'same first scripts:',all(gzip.decompress(decode(x.group(1)))==gzip.decompress(decode(y.group(1))) for x,y in zip(m[:2],list(re.finditer(r'globalScript\("([^"]*)"\);',out))[:2])))
