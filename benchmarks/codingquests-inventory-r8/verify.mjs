import fs from 'node:fs';import assert from 'node:assert/strict';import {InventoryLedger} from './inventory-ledger.mjs';
const cat={potion:5,axe:1,herb:8},bag=new InventoryLedger(6,cat),rows=[],cases=[];let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const totals=s=>{const t={potion:0,axe:0,herb:0};for(const x of s.slots){if(x){assert(x.qty>=1&&x.qty<=cat[x.id]);t[x.id]+=x.qty;checks++}}return t};
function test(t){let before=bag.snapshot(),a=totals(before),res=bag.apply(t),after=bag.snapshot(),b=totals(after);if(!res.ok)eq(after,before);else{eq(after.rev,before.rev+1);if(t.op==='add'||t.op==='remove'){a[t.id]+=(t.op==='add'?1:-1)*res.moved;eq(res.moved+res.overflow,t.qty)}eq(b,a);if(t.op==='move')eq(b,totals(before));}
 cases.push({kind:'apply',t});rows.push({res,state:after});return res}
function restore(s){let before=bag.snapshot(),res=bag.restore(s),after=bag.snapshot();if(!res)eq(after,before);cases.push({kind:'restore',s});rows.push({res,state:after});return res}
const op=(kind,extra)=>test({expected:bag.rev,op:kind,...extra});
eq(op('add',{id:'potion',qty:12,partial:false}).moved,12);eq(bag.snapshot().slots,[{id:'potion',qty:5},{id:'potion',qty:5},{id:'potion',qty:2},null,null,null]);
eq(op('add',{id:'axe',qty:4,partial:false}).code,'capacity');eq(op('add',{id:'axe',qty:4,partial:true}).overflow,1);eq(op('remove',{id:'potion',qty:13,partial:false}).code,'capacity');
eq(op('move',{from:0,to:2}).moved,3);eq(op('move',{from:0,to:0}).code,'invalid');eq(op('move',{from:0,to:3}).moved,2);eq(op('remove',{id:'potion',qty:0,partial:true}).code,'invalid');eq(test({expected:bag.rev-1,op:'add',id:'axe',qty:1,partial:true}).code,'stale');
eq(restore({version:2,rev:0,slots:Array(6).fill(null)}),false);eq(restore({version:1,rev:0,slots:[{id:'potion',qty:6},null,null,null,null,null]}),false);eq(restore({version:1,rev:0,slots:[{id:'unknown',qty:1},null,null,null,null,null]}),false);eq(restore({version:1,rev:0,slots:[{id:'potion',qty:-1},null,null,null,null,null]}),false);eq(restore(null),false);
let saved=JSON.parse(JSON.stringify(bag.snapshot()));eq(restore(saved),true);
let rng=24681;function rand(n){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng%n}
const ids=Object.keys(cat);
for(let i=0;i<5000;i++){let k=rand(7);if(k<2)op(k?'add':'remove',{id:ids[rand(3)],qty:rand(20)+1,partial:!!rand(2)});else if(k<5)op('move',{from:rand(6),to:rand(6)});else if(k===5)test({expected:bag.rev-1,op:'remove',id:ids[rand(3)],qty:1,partial:false});else op('add',{id:'invalid',qty:1,partial:true});if(i%257===0)eq(restore(JSON.parse(JSON.stringify(bag.snapshot()))),true)}
fs.writeFileSync('fixtures.json',JSON.stringify({size:6,catalog:cat,cases}));fs.writeFileSync('js-receipt.json',JSON.stringify({checks,rows,final:bag.snapshot()}));console.log('JS checks',checks,'cases',rows.length)
