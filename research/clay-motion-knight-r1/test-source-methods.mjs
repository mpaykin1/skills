import assert from 'node:assert/strict';import {plateShape} from './sculpted-plate.mjs';import {minWorldY}from './support-floor.mjs';
let poly=[[-1,-1],[.6,-1],[1,.2],[.2,1],[-1,.8]],f=plateShape(poly,.1,.12,1,()=>0);
assert(f(0,0,.12)<0);assert(f(2,0,.12)>0);assert(f(0,0,2)>0);
let mesh={geometry:{attributes:{position:{array:new Float32Array([0,-1,0,1,0,0,0,0,1])}}},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,2,0,1]}};assert.equal(minWorldY([mesh]),1);assert.throws(()=>minWorldY([]));
console.log('5 generic source geometry/support fixtures');
