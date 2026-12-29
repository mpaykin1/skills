// Reuse exact R9 far-route source functions in one standalone local worker.
// All source donor metadata comes from the authorized active scene. Finite source
// callbacks deliberately throw: no model/texture duplication or guessed source.
function createWinterPlanWorkerSource(seed,protos,functions,{firstLateralChunk=7n,baseProfile,newDomain}={}){
 const first=BigInt(firstLateralChunk);if(first<7n||!newDomain||newDomain.start===undefined||newDomain.end===undefined||!baseProfile||![baseProfile.gateZ,baseProfile.left,baseProfile.rightOpen,baseProfile.dx].every(Number.isFinite))throw Error('invalid far source profile');
 const json=JSON.stringify(protos);
 return functions.map(f=>f.toString()).join('\n')+'\nconst DONORS='+json+';const SEED='+JSON.stringify(seed)+';const FIRST='+JSON.stringify(String(first))+';const BASE='+JSON.stringify(baseProfile)+';const DOMAIN='+JSON.stringify({start:String(newDomain.start),end:String(newDomain.end)})+';'+
 '\nconst unavailable=()=>{throw Error("far-route touched protected finite source")};\n'+
 'const cfg={...BASE,sourceHeight:unavailable,sourceNormal:unavailable,sourceRoad:unavailable,seed:SEED},base=createWinterInfiniteTerrain(cfg),asset=createWinterAssetPlanner(base,DONORS),old={height:(c,o,x)=>asset.adjust(c,o,x,base.height(c,o,x))},legacyBranch=createWinterBranchNetwork(base,old,asset),domain=createWinterRoadFirstDomain(base,{start:DOMAIN.start,end:DOMAIN.end,networkStart:BigInt(FIRST)}),branch=domain.wrapBranch(legacyBranch),solids={...asset,layout:c=>domain.has(c)?[]:asset.layout(c)},oldR6={height:(c,o,x)=>domain.has(c)?domain.height(c,o,x):legacyBranch.adjust(c,o,x,old.height(c,o,x))},network=createWinterLateralNetwork(base,oldR6,solids,branch,branch.material,{firstLateralChunk:BigInt(FIRST),domain});\n'+
 'self.onmessage=e=>{const a=e.data;try{let c=BigInt(a.start);if(String(a.seed)!==String(SEED)||a.key!==String(SEED)+"|0:"+(-c-1n)||c<BigInt(FIRST)||(c-BigInt(FIRST))%6n!==0n)throw Error("invalid signed plan key");let plan=network.generate(c),transfer=plan?["D","X","A","Y","H","W"].map(k=>plan.vertical[k].buffer):[];self.postMessage({seed:String(SEED),key:a.key,ticket:a.ticket,plan},transfer);}catch(error){self.postMessage({seed:String(SEED),key:a.key,ticket:a.ticket,error:String(error?.message||error)})}};';
}
function createWinterBlobPlanWorker(seed,protos,functions,options){
 const source=createWinterPlanWorkerSource(seed,protos,functions,options);
 return ()=>{const url=URL.createObjectURL(new Blob([source],{type:'application/javascript'}));let w;try{w=new Worker(url);}finally{URL.revokeObjectURL(url);}return w;};
}
if(typeof module!=='undefined')module.exports={createWinterPlanWorkerSource,createWinterBlobPlanWorker};
