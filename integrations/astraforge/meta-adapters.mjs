import {runAssetPipeline} from './pipeline.mjs';
const requireFn=(host,key)=>{if(typeof host[key]!=='function')throw Error('Missing META backend: '+key);return host[key].bind(host)};
export async function executeMETA(input,host){
 const plan=await requireFn(host,'finishPlanGate')(input);
 if(plan?.decision!=='PASS')throw Error('META FINISH plan not accepted');
 const generate=requireFn(host,'generateAsset'),rig=requireFn(host,'rigAsset'),optimize=requireFn(host,'atlasOptimize'),integrate=requireFn(host,'integrateAsset'),validate=requireFn(host,'validateAsset'),review=requireFn(host,'independentReview'),publish=requireFn(host,'publishCandidate');
 return runAssetPipeline(input,{
 generate,rig,
 optimize:async asset=>{
  const result=await optimize(asset);
  if(result?.ok!==true||!result.artifact||!Number.isFinite(result.beforeBytes)||!Number.isFinite(result.afterBytes)||result.afterBytes>=result.beforeBytes||result.afterBytes<=0||result.parityApproved!==true||result.originalPreserved!==true)throw Error('Atlas optimization acceptance blocked');
  return result;
 },
 integrate,
 validate:async asset=>{
  const result=await validate(asset);
  if(result?.ok!==true||result.visualParity!==true||result.motionParity!==true||result.collisionApproved!==true)throw Error('META validation blocked');
  return result;
 },
 review,publish
 });
}
