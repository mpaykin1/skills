// Source actor identity adapter. Identity and faction are not combat allegiance or moral score.
const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object')freeze(v);return Object.freeze(o);};
export const ROLES=freeze({
 lyra:{name:'Лира',faction:'AEM',architecture:'prototype_dependent',types:['ash_scav'],persistent:true},
 legacy:{name:'Legacy',faction:'AEM',architecture:'obsolete_model',types:['ash_scav'],persistent:true},
 fugitive:{name:'Беглец',faction:'AEM',architecture:'autonomous',types:['ash_scav'],persistent:true},
 memory_owner:{name:'Хранитель памяти',faction:'AEM',architecture:'autonomous',types:['ash_scav']},
 evacuee:{name:'Эвакуируемый',faction:'AEM',architecture:'autonomous',types:['ash_nomad']},
 suspect:{name:'Неизвестный андроид',faction:'undetermined',architecture:'unverified',types:['ash_scav']},
 attacker:{name:'Нападающий',faction:'MSL',architecture:'protocol',types:['ash_soldier']},
 guard:{name:'Охрана',faction:'MSL',architecture:'protocol',types:['ash_soldier','ash_turret']},
 patrol:{name:'Патруль',faction:'MSL',architecture:'protocol',types:['ash_drone']},
 observer:{name:'Наблюдатель',faction:'MSL',architecture:'protocol',types:['ash_eye']},
 suppressor:{name:'Подавитель',faction:'MSL',architecture:'protocol',types:['ash_strider_s']},
 heavy:{name:'Тяжёлый модуль',faction:'MSL',architecture:'protocol',types:['ash_strider_m']},
 commander:{name:'Командный модуль',faction:'MSL',architecture:'protocol',types:['ash_colossus']},
 pursuer:{name:'Преследователь',faction:'MSL',architecture:'protocol',types:['ash_strider_m']},
 final_guard:{name:'Защитник ядра',faction:'MSL',architecture:'protocol',types:['ash_colossus']},
 root_threat:{name:'Аномалия корней',faction:'environment',architecture:'simulation',types:['ash_worm']},
 tree_threat:{name:'Лесоруб',faction:'MSL',architecture:'protocol',types:['tree_titan']}
});
const types=freeze({ash_nomad:['nomad','undetermined'],ash_scav:['scavenger','undetermined'],ash_soldier:['soldier','MSL'],ash_strider_s:['strider_s','MSL'],ash_strider_m:['strider_m','MSL'],ash_colossus:['colossus','MSL'],ash_drone:['drone_quad','MSL'],ash_eye:['drone_eye','MSL'],ash_turret:['turret','MSL'],tree_titan:['strider_m','MSL'],ash_worm:['ash_worm','environment']});
export function sourceProfile(type){
 const t=Object.hasOwn(types,type)?types[type]:null;
 return {type,model:t?.[0]??null,suggestedFaction:t?.[1]??'environment',renderer:'original'};
}
// Physical entities own their HP, transforms, AI and animation. This registry only owns narrative identity.
// Run-scoped bindings may never be reused by another actor after death/despawn.
export function createActorDirectory(){
 let run=0;const actors=new Map(),roles=new Map();
 const checkRun=r=>{if(r!==run)throw Error('Stale run');};
 function beginRun(){run++;actors.clear();roles.clear();return run;}
 function register(id,type){if(!Number.isSafeInteger(id)||id<1||typeof type!=='string')throw Error('Invalid actor');const old=actors.get(id);if(old){if(old.type!==type)throw Error('Actor identity reused');return;}actors.set(id,{id,type,status:'present',role:null});}
 function bind({run:r,id,role}){
  checkRun(r);const spec=Object.hasOwn(ROLES,role)?ROLES[role]:null,a=actors.get(id);
  if(!spec||!a||a.status!=='present'||!spec.types.includes(a.type))throw Error('Incompatible actor binding');
  if(a.role&&a.role!==role)throw Error('Actor already has identity');
  if(roles.has(role)&&roles.get(role)!==id)throw Error('Role already bound in this run');
  a.role=role;roles.set(role,id);return describe(id);
 }
 function retire(id,status){const a=actors.get(id);if(!a)return;if(!['dead','absent'].includes(status))throw Error('Invalid actor status');if(a.status==='dead')return;a.status=status;}
 function describe(id){const a=actors.get(id);if(!a)return null;const p=sourceProfile(a.type),s=a.role?ROLES[a.role]:null;return {...p,run,id,status:a.status,role:a.role,name:s?.name??null,faction:s?.faction??null,architecture:s?.architecture??null,persistent:!!s?.persistent};}
 function reconcile(live){const seen=new Set();for(const f of live){register(f.id,f.type);seen.add(f.id);if(f.hp<=0||f.state==='dissolve')retire(f.id,'dead');}for(const [id,a] of actors)if(a.status==='present'&&!seen.has(id))retire(id,'absent');}
 return Object.freeze({beginRun,register,bind,retire,reconcile,describe,role:role=>roles.has(role)?describe(roles.get(role)):null,view:()=>({run,actors:[...actors.keys()].map(describe)})});
}
