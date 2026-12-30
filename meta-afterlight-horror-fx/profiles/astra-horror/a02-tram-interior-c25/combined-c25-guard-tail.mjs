const c24=installTramGuideC24(T,tram,tramM,{enabled:true});for(const o of c24.old){const i=colliders.indexOf(o);if(i>=0)colliders.splice(i,1)}for(const o of c24.group.children)colliders.push(o);
import {installTramInteriorMountC25} from './tram-interior-mounts-c25.mjs';
root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
const hh=b=>crypto.createHash('sha256').update(b).digest('hex');
const allOld=[];root.traverse(o=>{if(o.isMesh)allOld.push(o)});
function sourceDigest(){
 let h=crypto.createHash('sha256');for(const o of allOld){h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));h.update(o.material?.uuid??'');for(const k of Object.keys(o.geometry.attributes).sort()){let a=o.geometry.attributes[k].array;h.update(k);h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}if(o.geometry.index){let a=o.geometry.index.array;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}}return h.digest('hex');
}
const oldMaterialPointers=allOld.map(o=>[o,o.material,o.material?.map,o.material?.normalMap,o.material?.roughnessMap,o.material?.metalnessMap,o.material?.onBeforeCompile]);
const mapsExact=()=>oldMaterialPointers.every(([o,m,a,n,r,b,f])=>o.material===m&&m?.map===a&&m?.normalMap===n&&m?.roughnessMap===r&&m?.metalnessMap===b&&m?.onBeforeCompile===f);
const sourceMap=()=>{const h=crypto.createHash('sha256');for(const[r,s]of legacy.sets){h.update(r);for(const k of ['map','roughnessMap','normalMap','alphaMap']){let a=s[k]?.image?.data;if(a)h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}}return h.digest('hex')};
const route=()=>{for(const c of colliders)c.userData.aabb=new T.Box3().setFromObject(c);return sampleRoute()};
const stateLight=()=>{let arr=[];scene.traverse(o=>{if(o.isLight)arr.push({name:o.name,type:o.type,position:o.getWorldPosition(V()).toArray(),color:o.color.getHex(),intensity:o.intensity,decay:o.decay,distance:o.distance,target:o.target?.getWorldPosition(V()).toArray()});});return arr;};
const light=()=>{const r=createWetBounce(T,root,scene,referenceBounceCamera,moonPos,cool.intensity,.225);if(r.light)r.light.removeFromParent();return r.receipt};
water=new T.Group();water.position.y=.225;
const rain=()=>{const s=createRoofRain(T,root,scene,{water,lights:[archLight,tramLight,...localWarmLights]});let r=s.allContacts(),p=s.probe();s.dispose();return{contacts:r,anchors:p.anchors.map(a=>({anchor:a.anchor,panePoint:a.panePoint,top:a.top,stop:a.stop,edge:a.edge}))}};
function hashArray(a){return hh(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}
function gather(label){
 console.log('guard',label,'route and source maps');
 const routeProof=route(),maps=sourceMap(),sourceData=sourceDigest(),lights=stateLight();console.log('guard',label,'water contact');
 const contact=buildWaterContact(T,root,.225);console.log('guard',label,'water visibility');
 const lamp=selectTransmittedLamp(T,kiosk,kioskTransmittedGlow,referenceBounceCamera,kioskBuild.light.getWorldPosition(V())),vis=buildWaterLightVisibility(T,root,.225,lamp.point,moonPos,kioskBuild.lamp);
 console.log('guard',label,'wet bounce and roof rain');const wet=light(),weather=rain();
 const result={sourceData,legacyMapPreviewSHA:maps,lights,route:routeProof,contactSHA:hashArray(contact.texture.image.data),visibilitySHA:hashArray(vis.texture.image.data),lamp:{...lamp,point:lamp.point.toArray()},wet,weather,roof:roofFabric.probe(),cable:cableSource.probe()};
 contact.texture.dispose();vis.texture.dispose();return result;
}
const colliderBase=colliders.slice(),c24Proof=JSON.stringify(c24.probe());const off=gather('C24 ON / C25 OFF');const c25=installTramInteriorMountC25(T,tram,tramM,{enabled:true});
for(const o of c25.parts)colliders.push(o);
root.updateMatrixWorld(true);const on=gather('C24 ON / C25 ON');
const nearWorld=new T.Box3;for(const o of c25.parts)nearWorld.union(new T.Box3().setFromObject(o,true));const waterGap=nearWorld.min.y-.225;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const rainRawDiff=off.weather.contacts.map((a,i)=>({i,base:a,next:on.weather.contacts[i]})).filter(q=>!eq(q.base,q.next));
const rainPhysicalDiff=rainRawDiff.filter(q=>{const a={...q.base,object:q.base.object?.[1]??null},b={...q.next,object:q.next.object?.[1]??null};return !eq(a,b)});
const ordinalShifts={};for(const q of rainRawDiff){if(q.base.object&&q.next.object){const d=q.next.object[0]-q.base.object[0];ordinalShifts[d]=(ordinalShifts[d]??0)+1;}}
const checks={C24Exact:JSON.stringify(c24.probe())===c24Proof,sourceDataExact:off.sourceData===on.sourceData,sourceMaterialPointersExact:mapsExact(),legacyMapPreviewExact:off.legacyMapPreviewSHA===on.legacyMapPreviewSHA,lightsExact:eq(off.lights,on.lights),routeExact:eq(off.route,on.route),contactBytesExact:off.contactSHA===on.contactSHA,visibilityBytesExact:off.visibilitySHA===on.visibilitySHA,lampExact:eq(off.lamp,on.lamp),wetBounceExact:eq(off.wet,on.wet),rainPhysicalExact:rainPhysicalDiff.length===0&&off.weather.contacts.length===on.weather.contacts.length,rainAnchorsExact:eq(off.weather.anchors,on.weather.anchors),roofExact:eq(off.roof,on.roof),cableExact:eq(off.cable,on.cable)};
c25.restore();colliders.splice(0,colliders.length,...colliderBase);root.updateMatrixWorld(true);checks.restoreSourceExact=sourceDigest()===off.sourceData;checks.restoreRouteExact=eq(route(),off.route);checks.C24ExactAfterRestore=JSON.stringify(c24.probe())===c24Proof;
const proof={scope:'Actual current protected combined R18/R2/K4+C10/C15/C30 and exact C24 ON, C25 local assembly CPU only; C09 native prior separately verified',checks,oldRoute:off.route,newRoute:on.route,minimumNewWorldHeightAboveWaterM:waterGap,rain:{rawSerializedExact:eq(off.weather,on.weather),rawChangedRecords:rainRawDiff.length,actualPhysicalDifferences:rainPhysicalDiff.length,ordinalShifts,trajectoryRecords:off.weather.contacts.length,anchorRecords:off.weather.anchors.length},off:{sourceData:off.sourceData,legacyMapPreviewSHA:off.legacyMapPreviewSHA,contactSHA:off.contactSHA,visibilitySHA:off.visibilitySHA},on:{sourceData:on.sourceData,legacyMapPreviewSHA:on.legacyMapPreviewSHA,contactSHA:on.contactSHA,visibilitySHA:on.visibilitySHA}};
fs.writeFileSync('combined-c25-protected-proof.json',JSON.stringify(proof,null,2));fs.writeFileSync('combined-c25-rain-raw-differences.json',JSON.stringify({rainRawDiff,rainPhysicalDiff},null,2));console.log(JSON.stringify(proof,null,2));if(Object.values(checks).some(x=>!x))throw Error('Protected C25 combined mismatch');
