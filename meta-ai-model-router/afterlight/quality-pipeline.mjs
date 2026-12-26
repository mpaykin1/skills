// Adapter contract: stages must be provided by actual executors, never simulated.
export const stages=Object.freeze([
 'referenceInventory','assetLibrary','semanticGeometry','pbrMaterials','organicDamage','globalIllumination','contactShadows','volumetrics','cinematicPost','characterMotion','physicalInteraction','livingWorld','referenceComparison','atlasLithium','postOptimizationComparison'
]);
export async function generateScene(input,executors){
 const missing=stages.filter(k=>typeof executors?.[k]!=='function');
 if(missing.length)return {status:'blocked',missing};
 let state={input,artifacts:[]};
 for(const stage of stages){
 const result=await executors[stage](state);
 if(!result||result.status!=='passed'||!result.artifact)return {status:'blocked',stage,reason:result?.reason??'Missing validated artifact'};
 state={...state,...result.state,artifacts:[...state.artifacts,{stage,artifact:result.artifact}]};
 }
 return {status:'candidate',state};
}
