import assert from 'node:assert/strict';
import {architecturePlan,shapeFingerprint,shapeDistance,createVariant,families} from './infinite.mjs';
assert.equal(shapeDistance([0,1,1],[1,1,0]),2/3);
assert.equal(shapeDistance([0,0],[0,0]),0);
assert.throws(()=>shapeDistance([1],[1,0]),/incompatible/);
assert.throws(()=>shapeDistance([2],[1]),/non-binary/);
assert.throws(()=>createVariant('viaduct',-1),/uint32/);
assert.throws(()=>createVariant('viaduct',42,[],100000),/resolution/);
assert.throws(()=>createVariant('viaduct',42,[{plan:architecturePlan('viaduct',1),fingerprint:[0]}]),/history fingerprint/);
for(const f of families){const a=shapeFingerprint(architecturePlan(f,42));assert.deepEqual(a,shapeFingerprint(architecturePlan(f,42)));assert.equal(a.length,24*18*14);assert.ok(a.some(Boolean));}
const a=createVariant('viaduct',42,[],72);
const b=createVariant('viaduct',42,[{plan:architecturePlan('sun-temple',7),fingerprint:shapeFingerprint(architecturePlan('sun-temple',7))}],72);
assert.deepEqual(a.qp,b.qp);assert.deepEqual(a.i,b.i);assert.ok(a.i.length>0);
assert.ok([...a.i].every(i=>i>=0&&i<a.qp.length/3));
console.log('PASS: six deterministic fingerprints, strict history, valid repeatable viaduct mesh');
