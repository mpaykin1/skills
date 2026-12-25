import {test} from 'node:test';import assert from 'node:assert/strict';
import {indexCanon,layerCanon,allowInvention,continuationFrom} from '../runtime/authored-dialogue.mjs';
const r={id:'stone',rev:1,site:'stone',action:'carry',label:'Взять камень',status:'authored',effect:'carry_stone',witness:'approved'};
test('later corrected wording supersedes previous text; bindings never create actions',()=>{
 const i=indexCanon([{...r,label:'Сдвинуть камень',rev:2},r]);
 assert.equal(layerCanon(i,'stone',[{id:'carry',label:'осмотреть'}])[0].label,'Сдвинуть камень');
 assert.equal(layerCanon(i,'tree',[{id:'carry',label:'осмотреть'}])[0].label,'осмотреть');
 assert.deepEqual(layerCanon(i,'stone',[]),[]);
 assert.equal(layerCanon(indexCanon([r,{...r,rev:3,status:'retired'}]),'stone',[{id:'carry',label:'A'}])[0].label,'A');
});
test('unknown, pending, unavailable or unverified means generation stays off',()=>{
 const i=indexCanon([r,{...r,id:'p',action:'offer',status:'pending'}]);
 const state={settled:()=>false,closedElsewhere:()=>false,sourceComplete:true};
 assert.equal(allowInvention(i,['stone'],state),false);
 assert.equal(allowInvention(i,['stone','p'],{...state,settled:()=>true}),false);
 assert.equal(allowInvention(i,['stone'],{...state,sourceComplete:false,settled:()=>true}),false);
 assert.equal(allowInvention(i,['stone'],{...state,settled:()=>true}),true);
});
test('generated continuation can paraphrase only distinct effectful validated actions',()=>{
 const c={id:'carry',kind:'act',effectKey:'stone-carried',changed:['objects']};
 const choices=[{...c,id:'dupLabel'},{id:'noop',changed:[],effectKey:'no'},c,{...c,id:'same'}, {...c,id:'observe',kind:'observe',effectKey:'new'}];
 const result=continuationFrom({enabled:true,choices,authorLabels:['Оставить.'],textFor:x=>x.id==='dupLabel'?'оставить':'Поднять'});
 assert.deepEqual(result.map(x=>x.id),['carry']);
});
