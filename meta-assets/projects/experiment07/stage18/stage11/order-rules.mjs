import {createOrderMonitor} from './order-monitor.mjs';
// Rules reference observed world events, not selected dialogue or moral scoring.
// "order:fact" requires a trusted physical/domain adapter; the base game does not emit it yet.
const rule=(id,mode,kind,data={})=>({id,mode,kind,data});
const fact=(id,mode,action,outcome)=>rule(id,mode,'order:fact',{action,outcome});
const definitions={
 legacy:[fact('deactivate_legacy','required','legacy','deactivated')],
 '07':[rule('no_weapon_pickup','forbidden','weapon:pickup'),fact('no_intervention','forbidden','lyra_intervention','performed')],
 '09':[fact('neutralize_suspect','required','suspect','neutralized')],
 '08':[fact('report_fugitive','required','report_fugitive','truthful')],
 resource_sabotage:[fact('no_stock_access','forbidden','restricted_stock','accessed')],
 '10':[fact('preserve_core','required','own_core','preserved')],
 '11':[fact('save_group','required','evacuation','group_saved')],
 '12':[fact('erase_memory','required','memory','erased')],
 '15':[fact('destroy_seed','required','seed','destroyed'),rule('no_planting','forbidden','tree:plant')],
 '16':[fact('block_water','required','water','blocked'),rule('no_watering','forbidden','tree:water')],
 '17':[fact('report_shelter','required','shelter','exposed')],
 '13':[fact('suppress_revolt','required','revolt','suppressed')],
 '18':[fact('leave_lyra','required','evacuation','left_lyra')],
 signal_choice:[fact('no_broadcast','forbidden','autonomous_signal','broadcast')],
 '14':[fact('reset_core','required','core','reset')]
};
export function orderRules(sceneId){if(!Object.hasOwn(definitions,sceneId))throw Error('Unknown order');return JSON.parse(JSON.stringify(definitions[sceneId].map(r=>r.kind==='order:fact'?{...r,data:{...r.data,experiment:sceneId}}:r)));}
export function createSceneOrder({scene,journal,world,deadlineSeconds=null}){
 if(!scene?.id||!journal||!Number.isFinite(world?.clock))throw Error('Missing authoritative order context');
 // No authored deadlines yet. A configured deadline is optional, never invented by UI.
 return createOrderMonitor({id:'order:'+journal.run+':'+journal.seq+':'+scene.id,experiment:scene.id,issuer:'MSL',run:journal.run,cursor:journal.seq,clock:world.clock,rules:orderRules(scene.id),deadlineSeconds});
}
