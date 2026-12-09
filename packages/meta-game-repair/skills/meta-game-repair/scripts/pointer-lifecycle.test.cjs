'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const make = require('./pointer-lifecycle.cjs');
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  test(type + ': owner only; reset once; only ordinary tap activates', () => {
    let offset = 1, active = true, activations = 0, resets = 0;
    let input = make({reset(){offset=0; active=false; resets++;}, activate(){activations++;}});
    assert.equal(input.start(1),true);
    assert.equal(input.start(2),false);
    assert.equal(input.finish(type,2,true),false);
    assert.equal(offset,1);
    assert.equal(input.finish(type,1,true),true);
    assert.equal(offset,0);
    assert.equal(active,false);
    assert.equal(input.finish('lostpointercapture',1,true),false);
    assert.equal(resets,1);
    assert.equal(activations,type==='pointerup'?1:0);
    assert.equal(input.start(3),true);
    assert.equal(input.finish('pointerup',3,false),true);
    assert.equal(activations,type==='pointerup'?1:0);
  });
}
