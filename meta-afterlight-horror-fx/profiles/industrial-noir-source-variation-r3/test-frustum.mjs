import assert from 'node:assert/strict';
import {intersectsFrustum as f} from './conservative-frustum.mjs';
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
assert.equal(f([-.5,-.5,-.5],[.5,.5,.5],I),true);
assert.equal(f([2,0,0],[3,1,1],I),false);
assert.equal(f([-.5,-.5,-.5],[2,2,2],I),true);
assert.equal(f([-3,-3,-3],[-2,-2,-2],I),false);
assert.throws(()=>f([1,0,0],[0,1,1],I));
console.log(JSON.stringify({status:'PASS',tests:5}));
