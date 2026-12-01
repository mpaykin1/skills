import {createProgressionObserver} from './progression-observer.mjs';
import {treeChoiceReadiness,treeActionReceipt} from './tree-progress.mjs';
// No action injection: player performs the original planting or watering.
export function createTreeActionHandlers(){
 function handler(experiment,choice){
  let observation=null,activeId=null;
  return Object.freeze({
   ready:world=>treeChoiceReadiness(experiment,choice,world?.tree),
   begin({token,baseline,run,cursor}){
    if(token.experiment!==experiment||token.choice!==choice||!treeChoiceReadiness(experiment,choice,baseline?.tree))throw Error('Tree action unavailable');
    observation=createProgressionObserver({run,cursor});activeId=token.id;
   },
   poll({token,baseline,world,events,run,seq,gap=false}){
    if(!observation||token.id!==activeId)throw Error('Tree action mismatch');
    observation.observe({run,seq,gap,events});const evidence=observation.view();
    if(evidence.blocked||evidence.facts.some(e=>e.kind==='tree:reset'||e.kind==='tree:debug'||e.kind==='tree:dry'))throw Error('Tree action reconciliation required');
    return treeActionReceipt({token,baseline,world,evidence});
   }
  });
 }
 return {'15':{plant:handler('15','plant')},'16':{water:handler('16','water')}};
}
