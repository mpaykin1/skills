from pathlib import Path as P
import argparse
p=argparse.ArgumentParser();p.add_argument('--fixture',type=P,required=True);p.add_argument('--out',type=P,required=True);q=p.parse_args();base=q.fixture.resolve();out=q.out.resolve();out.mkdir(parents=True,exist_ok=True)
module=P(__file__).resolve().parent/'submerged-paving-material.mjs'
s=base.read_text();anchor='const colliderBase=colliders.slice(),c24Proof=JSON.stringify(c24.probe());';assert s.count(anchor)==1
s=s.split(anchor)[0]
s+="""
import {installSubmergedPavingMaterial,METRIC_FIELD_GLSL} from '@MODULE@';
const c25=installTramInteriorMountC25(T,tram,tramM,{enabled:true});for(const p of c25.parts)colliders.push(p);
root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
const target=root.children.find(o=>o.name==='Broken flooded paving sector 1');if(!target)throw Error('missing target');const originalMat=target.material;
const all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});
function geoAll(){const h=crypto.createHash('sha256');for(const o of all){h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));for(const k of Object.keys(o.geometry.attributes).sort()){const a=o.geometry.attributes[k].array;h.update(k);h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}if(o.geometry.index){const a=o.geometry.index.array;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}}return h.digest('hex')}
const oldGeom=geoAll(),other=all.filter(o=>o!==target).map(o=>[o,o.material,o.material?.map,o.material?.normalMap,o.material?.roughnessMap,o.material?.metalnessMap,o.material?.onBeforeCompile]);const otherExact=()=>other.every(([o,m,c,n,r,me,on])=>o.material===m&&m?.map===c&&m?.normalMap===n&&m?.roughnessMap===r&&m?.metalnessMap===me&&m?.onBeforeCompile===on);
const initialMaps=[originalMat.map,originalMat.normalMap,originalMat.roughnessMap,originalMat.metalnessMap,originalMat.clearcoatRoughnessMap],origBefore={name:originalMat.name,roughness:originalMat.roughness,metalness:originalMat.metalness,color:originalMat.color.getHex(),onBeforeCompile:originalMat.onBeforeCompile,program:originalMat.customProgramCacheKey};
const before=gather('R19 exact prior all geometry/light/water/rain');
const selected=installSubmergedPavingMaterial(T,root,originalMat,{enabled:false});
const off=selected.probe();selected.mode(true);
const on=selected.probe(),after=gather('R19 selected material ON');
const protect={geometryExact:oldGeom===geoAll(),sameTargetGeometry:target.geometry===selected.mesh.geometry,otherMaterialsExact:otherExact(),oldSourceMapPointersExact:initialMaps.every((m,i)=>m===[originalMat.map,originalMat.normalMap,originalMat.roughnessMap,originalMat.metalnessMap,originalMat.clearcoatRoughnessMap][i]),oldSourceUntouched:origBefore.name===originalMat.name&&origBefore.roughness===originalMat.roughness&&origBefore.metalness===originalMat.metalness&&origBefore.color===originalMat.color.getHex()&&origBefore.onBeforeCompile===originalMat.onBeforeCompile&&origBefore.program===originalMat.customProgramCacheKey};
for(const k of ['legacyMapPreviewSHA','lights','route','contactSHA','visibilitySHA','lamp','wet','weather','roof','cable'])protect[k+'Exact']=JSON.stringify(before[k])===JSON.stringify(after[k]);
selected.mode(false);const restore=selected.probe();protect.exactOffRestore=JSON.stringify(off)===JSON.stringify(restore);
if(Object.values(protect).some(v=>!v))throw Error('protected runtime source differs '+JSON.stringify(protect));
let shader={vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader,uniforms:{}};selected.material.onBeforeCompile(shader,null);if(!shader.vertexShader.includes('vMetaPaveRest=position')||!shader.fragmentShader.includes('metaPaveField(vMetaPaveRest)')||shader.uniforms.metaPaveOn.value!==0)throw Error('real physical shader source not installed');
selected.mode(true);if(shader.uniforms.metaPaveOn.value!==1)throw Error('actual runtime uniform does not update');
const negatives=[];
for(const k of ['wrong owner','wrong original pointer']){
 let n=target.name;try{if(k==='wrong owner')target.name='unsupported exact source';installSubmergedPavingMaterial(T,root,originalMat,{enabled:true});negatives.push({name:k,rejected:false})}catch(e){negatives.push({name:k,rejected:true,error:e.message})}finally{target.name=n}
}
if(negatives.some(v=>!v.rejected))throw Error('failed source negative');
const final=bakeDetail(T,'pavement',341,512),next=final.material;transfer(originalMat,next);originalMat.clearcoatRoughnessMap=next.clearcoatRoughnessMap;
selected.syncMaps();const finalProbe=selected.probe();
if(!finalProbe.originalMapPointersExact||finalProbe.oldMaps.filter(k=>['map','normalMap','roughnessMap','metalnessMap','clearcoatRoughnessMap'].includes(k.name)).some(k=>k.size!==512||!k.exact))throw Error('actual final texture sync source mismatch');
const mapSha={};for(const k of ['map','normalMap','roughnessMap','metalnessMap']){const a=originalMat[k].image.data;mapSha[k]=hashArray(a);fs.writeFileSync('@OUTPUT@/actual-paving-'+k+'.rgba',Buffer.from(a.buffer,a.byteOffset,a.byteLength))}
const g=target.geometry;for(const name of ['position','normal','uv','color']){const a=g.attributes[name].array;fs.writeFileSync('@OUTPUT@/actual-paving-'+name+'.f32',Buffer.from(a.buffer,a.byteOffset,a.byteLength))}
const ix=g.index.array;fs.writeFileSync('@OUTPUT@/actual-paving-index.u32',Buffer.from(Uint32Array.from(ix).buffer));fs.writeFileSync('@OUTPUT@/material-field.glsl',METRIC_FIELD_GLSL);
const summary={scope:'actual combined R19 prebatch source material-only audit; not native scene or artistic acceptance; no water/geometry change',protect,off,on,restore,finalProbe,negatives,wholeSourceGeometrySHA:oldGeom,exactOldPavementFinalMaps:mapSha,route:before.route,contactSHA:before.contactSHA,visibilitySHA:before.visibilitySHA,actualSourceRecords:target.userData.surfaceParts.map(p=>({seed:p.seed,first:p.first,count:p.count,start:p.start,vertices:p.vertices,center:p.center})),shaderActualPhysicalAnchors:true};
fs.writeFileSync('@OUTPUT@/actual-r19-paving-material-proof.json',JSON.stringify(summary,null,2));console.log(JSON.stringify({protect,negatives,finalProbe,route:before.route,contactSHA:before.contactSHA,visibilitySHA:before.visibilitySHA},null,2));
"""
(out/'audit-paving-material.mjs').write_text(s.replace('@OUTPUT@',str(out)).replace('@MODULE@',str(module)))
