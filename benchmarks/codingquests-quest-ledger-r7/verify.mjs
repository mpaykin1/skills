import fs from 'node:fs';import assert from 'node:assert/strict';import {QuestLedger} from './quest-ledger.mjs';
const f=JSON.parse(fs.readFileSync('fixtures.json'));let checks=0;const check=(a,b)=>{assert.deepEqual(a,b);checks++};
const l=new QuestLedger(f.scope,f.defs);const traces=[];
for(const {ok,...e} of f.events){e.scope=f.scope;const before=l.snapshot();check(l.apply(e),ok);if(!ok)check(l.snapshot(),before);traces.push(l.snapshot())}
check(l.snapshot().earned,['fixture-campaign:find','fixture-campaign:gate']);check(QuestLedger.restore(f.scope,f.defs,l.snapshot()).snapshot(),l.snapshot());
for(const [k,v] of [['cursor',99],['version',2],['earned',[]],['scope','other']]){assert.throws(()=>QuestLedger.restore(f.scope,f.defs,{...l.snapshot(),[k]:v}));checks++}
const bogus=l.snapshot();bogus.states.find.counts.keys=0;assert.throws(()=>QuestLedger.restore(f.scope,f.defs,bogus));checks++;
for(const e of [null,3,{}, {scope:3,seq:8,kind:'start',quest:'gate'},{scope:f.scope,seq:8,kind:7},{scope:f.scope,seq:8,kind:'start',quest:99},{scope:f.scope,seq:8,kind:'event',type:99,value:'key',count:1},{scope:f.scope,seq:8,kind:'event',type:'item_collected',value:'key',count:'1'}]){const before=l.snapshot();check(l.apply(e),false);check(l.snapshot(),before)}
for(const b of [null,[],{}, {version:'1',scope:f.scope,journal:[],cursor:0},{version:1,scope:5,journal:[],cursor:0},{version:1,scope:f.scope,journal:[],cursor:'0'}]){assert.throws(()=>QuestLedger.restore(f.scope,f.defs,b));checks++}
for(let n=0;n<1000;n++){const z=new QuestLedger('stress',f.defs,2);check(z.apply({scope:'stress',seq:1,kind:'start',quest:'find'}),true);check(z.apply({scope:'stress',seq:2,kind:'event',type:'item_collected',value:'key',count:1000000}),true);check(z.snapshot().states.find.counts.keys,3);check(z.apply({scope:'stress',seq:3,kind:'start',quest:'gate'}),false);check(z.snapshot().cursor,2)}
fs.writeFileSync('js-receipt.json',JSON.stringify({checks,traces},null,2));
console.log('JS checks',checks);
