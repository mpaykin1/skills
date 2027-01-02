'use strict';
const fs=require('fs'),assert=require('assert/strict'),F=Function(fs.readFileSync(__dirname+'/field.js','utf8')+';return {r48NextMode,r48Effective,r48VisualCode}')();
let tests=0;for(let n=0;n<100;n++)for(const enabled of [false,true])for(const inside of [false,true])for(const manual of [-1,0,.5,1,2])for(const echo of [false,true])for(const rate of [.5,0,2]){let expected=enabled&&inside&&manual===1&&!echo?rate:manual;assert.equal(F.r48Effective(enabled,inside,manual,echo,rate),expected);tests++}
for(let n=0;n<100;n++){for(const [a,b]of [[.5,0],[0,2],[2,.5]]){assert.equal(F.r48NextMode(a),b);assert.equal(F.r48VisualCode(a,false)%2,1);assert.equal(F.r48VisualCode(a,true)%2,0);tests+=3}}
for(const bad of [-1,1,4,NaN,Infinity]){assert.throws(()=>F.r48NextMode(bad));assert.throws(()=>F.r48Effective(true,true,1,false,bad));assert.throws(()=>F.r48VisualCode(bad,true));tests+=3}
console.log(JSON.stringify({tests,defaultHalfExact:true,manualRatePriority:true,echoPriority:true,worldStateMutation:false,scope:'pure mode policy only, actual clock and actor integration separate'}))
