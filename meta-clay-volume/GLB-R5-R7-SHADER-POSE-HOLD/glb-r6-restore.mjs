// Source-authorized material-only reconstruction for ClayVolume3 exact GLB.
// The expected source object is used for independent QA, not replacement geometry.
import {THREE as T,kit,addFingerprint} from './model-r3.mjs';
const keys=['color','roughness','metalness','sheen','sheenRoughness','sheenColor','clearcoat','clearcoatRoughness','side','vertexColors','opacity','transparent','alphaTest','depthWrite','depthTest','flatShading','wireframe','ior','specularIntensity','specularColor','transmission','thickness','attenuationDistance','attenuationColor','iridescence','iridescenceIOR','iridescenceThicknessRange','anisotropy','anisotropyRotation','defines'];
const state=m=>Object.fromEntries(keys.map(k=>[k,m[k]?.toArray?.()??m[k]]));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
async function compile(m){
 const s={vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader,uniforms:T.UniformsUtils.clone(T.ShaderLib.physical.uniforms)};
 m.onBeforeCompile(s,{});
 return {meta:{route:'source-clay-physical-fingerprint-v2',runtimeShaderRequired:true,uniforms:Object.fromEntries(Object.entries(s.uniforms).filter(([k])=>/^u(MP|Clay)/.test(k)).map(([k,v])=>[k,typeof v.value==='number'?v.value:v.value?.toArray?.()??v.value])),vertexSHA:await hash(s.vertexShader),fragmentSHA:await hash(s.fragmentShader)},key:m.customProgramCacheKey(),shader:s};
}
export async function restoreAgainstSource(source,loaded){
 const actual=[],sourceNodes=[];source.root.traverse(o=>sourceNodes.push(o));loaded.scene.traverse(n=>{const id=n.userData.metaId;if(id!==undefined){if(actual[id])throw Error('duplicate source id');actual[id]=n}});
 if(actual.length!==135||sourceNodes.length!==135)throw Error('source node count');
 const staged=[];let physicalFields=0,materials=0;for(let i=0;i<sourceNodes.length;i++){
  const a=sourceNodes[i],b=actual[i];if(!b||b.userData.metaParent!==(a.parent?sourceNodes.indexOf(a.parent):-1))throw Error('source parent id');if(!a.isMesh)continue;
  const m=b.material,expected=await compile(a.material),u=m.userData.metaSurface?.uniforms;
  if(!u||!eq(expected.meta,m.userData.metaSurface))throw Error('source metadata '+i);
  const seed=Math.round(u.uMPOffset/.619);if(seed*.619!==u.uMPOffset||u.uClaySeed!==0||u.uMPPrint!==1||u.uMPFinish!==1||!eq(u.uClayLamp,[0,0]))throw Error('source uniform '+i);
  const shine=Math.round(m.clearcoat/.12*1e12)/1e12,detail=Math.round(u.uClayDetail/.007*1e12)/1e12,d=kit.clay(m.color,{detail,prints:u.uClayPrints,scale:u.uClayScale,boil:u.uClayBoil,shine,tint:u.uClayTint,wax:u.uClayWax,grip:u.uClayGrip,offset:u.uClayOff,hand:u.uClayHand??0,rest:!!m.defines.CLAY_REST,side:m.side,vertexColors:m.vertexColors});
  addFingerprint(d,seed,u.uMPStrength,u.uMPKind);
  const test=await compile(d);if(!eq(state(d),state(a.material))||!eq(test.meta,expected.meta)||test.key!==expected.key)throw Error('source physical shader '+i);
  staged.push({n:b,d,old:m,cast:a.castShadow,receive:a.receiveShadow,meta:structuredClone(m.userData.metaSurface)});materials++;physicalFields+=keys.length;
 }
 if(materials!==99)throw Error('material count');
 for(const {n,d,old,cast,receive,meta} of staged){n.geometry.computeBoundingSphere();n.geometry.computeBoundingBox();n.material=d;n.castShadow=cast;n.receiveShadow=receive;d.userData.metaSurface=meta;old.dispose();}
 return {actual,sourceNodes,receipt:{materials,physicalFields,sourceShaderHashes:materials*2,sourceUniformsExact:true,allParentExact:true,sourceBoundsRecomputed:true}};
}
