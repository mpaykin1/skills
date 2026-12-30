import assert from 'node:assert/strict';import {frameWarpReject as gate,WARP_LIMITS} from './frame-warp.mjs';
const base={ageMs:16.7,sameWorld:true,reflectionEnabled:false,translation:.02,angleDeg:2,overscan:1.12};
assert.equal(gate(base),null);
const negatives=[['sameWorld',false,'changed-world'],['reflectionEnabled',true,'view-dependent-reflections'],['ageMs',51,'pose-age'],['ageMs',-1,'pose-age'],['ageMs',NaN,'pose-age'],['translation',.081,'translation-limit'],['translation',NaN,'translation-limit'],['angleDeg',4.01,'rotation-limit'],['angleDeg',NaN,'rotation-limit'],['overscan',.99,'overscan-range'],['overscan',1.251,'overscan-range']];
for(const [k,v,r] of negatives)assert.equal(gate({...base,[k]:v}),r);
assert.equal(gate({...base,ageMs:50,translation:.08,angleDeg:4,overscan:1.25}),null);
console.log(JSON.stringify({validCases:2,rejectedInvalid:negatives.length,limits:WARP_LIMITS}));
