const {installCanopyLocalLight,canopySourceBind,canopyDirectionalChunk}=await import('./canopy-local-light.mjs');
const {CANOPY_TRANSFER}=await import('./canopy-transfer-cache.mjs');
const shaBytes=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const before=rfMetal.map(o=>({bind:canopySourceBind(o),position:shaBytes(o.geometry.attributes.position.array),normal:shaBytes(o.geometry.attributes.normal.array),index:shaBytes(o.geometry.index.array),uv:shaBytes(o.geometry.attributes.uv.array),color:shaBytes(o.geometry.attributes.color.array),map:shaBytes(o.material.map.image.data),orm:shaBytes(o.material.roughnessMap.image.data),normalMap:shaBytes(o.material.normalMap.image.data),matColor:o.material.color.toArray(),metal:o.material.metalness,rough:o.material.roughness}));
const negative=[];
for(const [name,mut] of [
 ['checksum',{...CANOPY_TRANSFER,checksum:0}],
 ['length',{...CANOPY_TRANSFER,data:CANOPY_TRANSFER.data.slice(0,-8)}],
 ['source direction',{...CANOPY_TRANSFER,directions:[[1,0,0],CANOPY_TRANSFER.directions[1]]}],
 ['binding',{...CANOPY_TRANSFER,table:CANOPY_TRANSFER.table.map((x,i)=>i?[...x]:[x[0],x[1],0,x[3],x[4]])}]
]){const n=installCanopyLocalLight(T,roofFabric.parts,{cool,sun,cache:mut});if(n.ok||rfMetal.some(o=>o.geometry.attributes.canopyTransfer))throw Error('negative accepted '+name);negative.push({name,reason:n.probe().reason})}
const ctrl=installCanopyLocalLight(T,roofFabric.parts,{cool,sun,cache:CANOPY_TRANSFER,enabled:false});
if(!ctrl.ok)throw Error('actual cache rejected '+JSON.stringify(ctrl.probe()));
const after=rfMetal.map(o=>({bind:canopySourceBind(o),position:shaBytes(o.geometry.attributes.position.array),normal:shaBytes(o.geometry.attributes.normal.array),index:shaBytes(o.geometry.index.array),uv:shaBytes(o.geometry.attributes.uv.array),color:shaBytes(o.geometry.attributes.color.array),map:shaBytes(o.material.map.image.data),orm:shaBytes(o.material.roughnessMap.image.data),normalMap:shaBytes(o.material.normalMap.image.data),matColor:o.material.color.toArray(),metal:o.material.metalness,rough:o.material.roughness}));
if(JSON.stringify(before)!==JSON.stringify(after))throw Error('old geometry/maps/material fields changed');
const uniforms=[],shaderChecks=[];
for(const m of new Set(rfMetal.map(o=>o.material))){const sh={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(sh,null);if(!sh.vertexShader.includes('vCanopyTransfer=canopyTransfer')||!sh.fragmentShader.includes('canMat.specularColor=mix(material.specularColor')||!sh.fragmentShader.includes('reflectedLight.indirectDiffuse*=clamp(vCanopyTransfer.x')||sh.uniforms.canopyL05.value!==0||sh.uniforms.canopyL06.value!==0)throw Error('shader injection failed');uniforms.push(sh.uniforms);shaderChecks.push({name:m.name,fragmentSHA:crypto.createHash('sha256').update(sh.fragmentShader).digest('hex'),vertexSHA:crypto.createHash('sha256').update(sh.vertexShader).digest('hex'),programKey:m.customProgramCacheKey()})}
ctrl.set(true,false);if(!uniforms.every(u=>u.canopyL05.value===1&&u.canopyL06.value===0))throw Error('L05 independent');
ctrl.set(false,true);if(!uniforms.every(u=>u.canopyL05.value===0&&u.canopyL06.value===1))throw Error('L06 independent');
ctrl.inspection(true);if(!uniforms.every(u=>u.canopySceneView.value===0))throw Error('isolated inspection should not inherit world occluders');
ctrl.inspection(false);ctrl.set(false,false);if(!uniforms.every(u=>u.canopyL05.value===0&&u.canopyL06.value===0&&u.canopySceneView.value===1))throw Error('OFF restore failed');
const packed=Buffer.concat(rfMetal.map(o=>Buffer.from(o.geometry.attributes.canopyTransfer.array)));if(shaBytes(packed)!==CANOPY_TRANSFER.transferSHA256)throw Error('actual cache bytes changed');
const localRoofBatch=batchRoofFabric(T,mergeGeometries,root,roofFabric,cityBatchMeta);localRoofBatch.toggle(true);let merged=0;
for(const o of localRoofBatch.outputs){if(!o.material?.name?.startsWith('RF ')||o.material.transparent)continue;const a=o.geometry.attributes.canopyTransfer;if(!a||a.itemSize!==3||!a.normalized||!(a.array instanceof Uint8Array))throw Error('merged transfer format failed');const pieces=rfMetal.filter(x=>x.material===o.material);const exact=Buffer.concat(pieces.map(x=>Buffer.from(x.geometry.attributes.canopyTransfer.array)));if(!Buffer.from(a.array).equals(exact))throw Error('merged transfer order not exact '+o.name);merged++;}
if(merged!==3)throw Error('unexpected opaque RF batches');
const f=installHeightDepthFog(T,root,{tiers:state.architecture.hillCity.tiers,waterLevel:.225,legacyFog:scene.fog});for(const m of new Set(rfMetal.map(o=>o.material))){const sh={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(sh,null);if(!sh.fragmentShader.includes('canMat.specularColor=mix(material.specularColor')||!sh.uniforms.metaFogMode)throw Error('fog wrapper lost canopy transfer')}
const report={scope:'Exact R18/K4 CPU actual roof source; no native claim',probe:ctrl.probe(),originalGeometryMapMaterialExact:true,cacheSHAExact:true,negative,shaderChecks,mergedOpaqueBatches:merged,mergedTransferBytesExact:true,existingFogComposed:true,inspectionWorldTransferDisabled:true,independentModesRestored:true,actualRoofBatchReceipt:localRoofBatch.receipt};
fs.writeFileSync(new URL('runtime-cpu.json',import.meta.url),JSON.stringify(report,null,2));console.log('L05L06 runtime CPU',JSON.stringify(report));
