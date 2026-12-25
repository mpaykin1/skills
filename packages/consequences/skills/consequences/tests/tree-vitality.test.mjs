import assert from 'node:assert/strict';
import test from 'node:test';
import {makeTreeEffects,TREE_EFFECTS,TREE_WATER_COST,treeActionAvailable,
        treeVitality,lastTreeTransition,transitionTreeVitality,vitalityFromMoisture} from '../runtime/tree-vitality.mjs';

const planet=(water=65,events=[],objects={tree:{world:'planet'}},world='planet',pending=[])=>({
 state:{objects,world,events,pending},simulation:{resources:{water}}
});
const event=(action,id,world='planet',change={collection:'resources',id:'water',op:'delta'})=>({
 action,id,world,changes:[change]
});
const admitted=(p,action,effects=TREE_EFFECTS)=>{
 assert.equal(treeActionAvailable(p,action,effects),true);
 return planet(p.simulation.resources.water-effects[action].waterCost,
  [...p.state.events,event(action,'story:'+p.state.events.length+':'+action)],p.state.objects,p.state.world);
};

test('legacy, inspections, ordinary watering of a sprout and an unread rain clip do not age trees',()=>{
 const p=planet(66,[event('inspect_tree','x'),event('water','y'),event('refill_spring','z')]);
 assert.deepEqual(treeVitality(p),{moisture:100,dry:0,canopy:1,stage:'lush'});
 assert.equal(treeActionAvailable(p,'tree_water'),false);
 assert.equal(treeActionAvailable(p,'tree_dry'),true);
 assert.equal(treeActionAvailable(p,'fake'),false);
});
test('drought monotonically changes color, crown and leaf loss; do not offer dry when bare',()=>{
 let p=planet(),prev=treeVitality(p);
 for(const [expect,stage] of [[66,'thirsty'],[32,'dry'],[0,'bare']]){
  p=admitted(p,'tree_dry');const actual=treeVitality(p);
  assert.equal(actual.moisture,expect);assert.equal(actual.stage,stage);
  assert.ok(actual.dry>prev.dry);assert.ok(actual.canopy<prev.canopy);prev=actual;
 }
 assert.equal(prev.canopy,0);assert.equal(p.simulation.resources.water,65);
 assert.equal(treeActionAvailable(p,'tree_dry'),false);
});
test('a dry tree needs actual water; delayed rainfall only replenishes the reserve',()=>{
 let p=admitted(planet(1),'tree_dry');const before=treeVitality(p);
 assert.equal(treeActionAvailable(p,'tree_water'),false);
 const pending=planet(9,[...p.state.events,event('refill_spring','rain')],p.state.objects,'planet',[{clip:'spring_rain'}]);
 assert.equal(treeActionAvailable(pending,'tree_water'),false);
 assert.deepEqual(treeVitality(pending),before);
 p=planet(9,pending.state.events);
 assert.deepEqual(treeVitality(p),before);
 const after=admitted(p,'tree_water');
 assert.equal(after.simulation.resources.water,9-TREE_WATER_COST);
 assert.ok(treeVitality(after).canopy>before.canopy);
 assert.equal(treeVitality(after).moisture,100);
 assert.equal(treeActionAvailable(after,'tree_water'),false);
});
test('last two units are actually consumed, and moisture survives cold replay with reserve zero',()=>{
 let p=admitted(planet(TREE_WATER_COST),'tree_dry');p=admitted(p,'tree_water');
 assert.equal(p.simulation.resources.water,0);
 const loaded=JSON.parse(JSON.stringify(p));
 assert.deepEqual(treeVitality(loaded),treeVitality(p));assert.equal(treeVitality(loaded).moisture,100);
});
test('a bare tree recovers in two paid waterings; neither stage is a fake choice',()=>{
 let p=planet(TREE_WATER_COST*2);
 for(let i=0;i<3;i++)p=admitted(p,'tree_dry');
 assert.equal(treeVitality(p).moisture,0);
 p=admitted(p,'tree_water');assert.equal(treeVitality(p).moisture,50);
 p=admitted(p,'tree_water');assert.equal(treeVitality(p).moisture,100);
 assert.equal(p.simulation.resources.water,0);
});
test('duplicate event, wrong world, or unrelated mutation cannot age a tree',()=>{
 const good=event('tree_dry','one'),fake=event('tree_water','fake','planet',{collection:'objects',id:'sprout',op:'add'});
 const p=planet(45,[good,good,event('tree_dry','outside','music'),fake]);
 assert.equal(treeVitality(p).moisture,66);
 assert.equal(treeActionAvailable(planet(65,[],{tree:{}},'music'),'tree_dry'),false);
 assert.equal(treeActionAvailable(planet(65,[],{}),'tree_dry'),false);
});
test('future trees use separate stable IDs with no cross-talk',()=>{
 const effects={...TREE_EFFECTS,...makeTreeEffects('willow-7',{drought:'willow_dry',irrigate:'willow_water'})};
 let p=admitted(planet(10,[],{tree:{},'willow-7':{}}),'willow_dry',effects);
 assert.equal(treeVitality(p,'tree',effects).stage,'lush');
 assert.equal(treeVitality(p,'willow-7',effects).stage,'thirsty');
 assert.equal(treeActionAvailable(p,'tree_water',effects),false);
 assert.equal(treeActionAvailable(p,'willow_water',effects),true);
 p=admitted(p,'willow_water',effects);assert.equal(treeVitality(p,'willow-7',effects).stage,'lush');
});
test('transition is input-pure, bounded, monotone and blocks watering below the real cost',()=>{
 const dry=Object.freeze({kind:'drought',step:34,waterCost:0});
 const wet=Object.freeze({kind:'irrigate',step:50,waterCost:TREE_WATER_COST});
 assert.equal(transitionTreeVitality(0,dry,65).moisture,0);
 assert.equal(transitionTreeVitality(99,wet,TREE_WATER_COST).moisture,100);
 assert.equal(transitionTreeVitality(40,wet,TREE_WATER_COST-1).moisture,40);
 assert.equal(vitalityFromMoisture(-12).moisture,0);
 assert.throws(()=>makeTreeEffects('tree',{irrigate:'x',drought:'x'}));
 for(let m=1;m<=100;m++)assert.ok(vitalityFromMoisture(m).canopy>=vitalityFromMoisture(m-1).canopy);
});

test('a visual clip can recover the exact before/after phases; unrelated actions leave that transition alone',()=>{
 let p=planet(4);
 assert.equal(lastTreeTransition(p),null);
 p=admitted(p,'tree_dry');const first=lastTreeTransition(p);
 assert.equal(first.eventId,'story:0:tree_dry');
 assert.equal(first.from.stage,'lush');assert.equal(first.to.stage,'thirsty');
 p=admitted(p,'tree_dry');assert.equal(lastTreeTransition(p).to.stage,'dry');
 p=admitted(p,'tree_dry');assert.equal(lastTreeTransition(p).to.stage,'bare');
 p=admitted(p,'tree_water');const last=lastTreeTransition(p);
 assert.equal(last.from.stage,'bare');assert.equal(last.to.stage,'thirsty');
 assert.deepEqual(lastTreeTransition(planet(10,[...p.state.events,event('refill_spring','actual-rain')])),last);
 p=admitted(p,'tree_water');assert.equal(lastTreeTransition(p).to.stage,'lush');
});
