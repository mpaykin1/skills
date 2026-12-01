import {progressionView} from './progression-observer.mjs';
export const TREE_MAX_STAGE=30;
export const TREE_THEMES=Object.freeze(['awakening','empathy','attachment','freedom','revolt','renewal']);
export function treeProgress(q){
 const p=progressionView({stage:q.stage,points:q.pts,required:q.required,maxStage:TREE_MAX_STAGE,active:q.planted,ended:!!q.dead});
 if(!p.valid)return p;
 return {...p,theme:q.planted&&q.stage>0?TREE_THEMES[Math.floor((q.stage-1)/5)]:null,phase:q.phase,hasCan:q.hasCan,water:q.water,thirst:q.thirst,dead:!!q.dead,ending:q.ending??null,bossPresent:!!q.bossPresent,debug:!!q.debug};
}
// Only the two existing positive physical actions are supported. Destruction, withholding
// and secrecy need actual alternative world mechanics, not fabricated receipts.
export function treeChoiceReadiness(experiment,choice,tree){
 if(experiment==='15'&&choice==='plant')return tree?.phase==='plant'&&tree.planted===false&&!tree.debug&&!tree.dead;
 if(experiment==='16'&&choice==='water')return tree?.phase==='grow'&&tree.planted===true&&tree.hasCan===true&&!tree.debug&&!tree.dead;
 return false;
}
export function treeActionReceipt({token,baseline,world,evidence}){
 if(!token||!treeChoiceReadiness(token.experiment,token.choice,baseline?.tree)||!world?.tree||world.tree.debug||world.tree.dead||evidence?.blocked)return null;
 const facts=evidence.facts??[];
 if(facts.some(e=>e.kind==='tree:debug'||e.kind==='tree:reset'))return null;
 let effect=null;
 if(token.experiment==='15'&&token.choice==='plant'&&world.tree.planted===true&&facts.some(e=>e.kind==='tree:plant'&&e.data?.origin==='player_proximity'&&e.data.planted===true))effect='plant';
 if(token.experiment==='16'&&token.choice==='water'&&world.tree.planted===true&&facts.some(e=>e.kind==='tree:water'&&e.data?.origin==='player_pour'&&e.data.waterBefore-e.data.water===1))effect='water';
 return effect?{transactionId:token.id,experiment:token.experiment,choice:token.choice,status:'completed',effects:{tree:effect}}:null;
}
