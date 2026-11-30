// Explicit identity binding across runs. Role, model and local entity ID do not establish persistent identity.
const copy=x=>JSON.parse(JSON.stringify(x));
const valid=x=>typeof x==='string'&&x.length>0&&x.length<=180;
export function createCampaignIdentity({campaignId,saveData=null}){
 if(!valid(campaignId))throw Error('Missing campaign identity');
 const people=new Map(),bindings=new Map();let run=null;
 function register({id,profileId}){if(!valid(id)||!valid(profileId))throw Error('Invalid persistent actor');const old=people.get(id);if(old){if(old.profileId!==profileId)throw Error('Persistent profile mismatch');return;}people.set(id,{id,profileId,life:'alive'});}
 function beginRun(r){if(!Number.isSafeInteger(r)||r<0||run!==null&&r<=run)throw Error('Invalid run transition');run=r;bindings.clear();}
 function bind({run:r,localId,id,profileId}){const p=people.get(id);if(run===null||r!==run||!valid(localId)||!p||p.life!=='alive'||p.profileId!==profileId)throw Error('Invalid persistent binding');if(bindings.has(localId)&&bindings.get(localId)!==id||[...bindings].some(([k,v])=>v===id&&k!==localId))throw Error('Identity alias conflict');bindings.set(localId,id);}
 function resolve(r,localId){return r===run?bindings.get(localId)??null:null;}
 function confirmDeath(r,localId){const id=resolve(r,localId);if(!id)throw Error('Unbound death');people.get(id).life='dead';}
 if(saveData){if(saveData.version!==1||saveData.campaignId!==campaignId||!Array.isArray(saveData.people))throw Error('Invalid identity save');for(const p of saveData.people){if(people.has(p.id)||!['alive','dead'].includes(p.life))throw Error('Invalid saved identity');register(p);people.get(p.id).life=p.life;}}
 return Object.freeze({register,beginRun,bind,resolve,confirmDeath,save:()=>({version:1,campaignId,people:[...people.values()].map(copy)}),view:()=>({run,people:[...people.values()].map(copy),bindings:[...bindings]})});
}
