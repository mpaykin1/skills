import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';
const require = createRequire(import.meta.url);
const stairs = require('../traversal.js');

// Verify the existing guided actor route against its actual deck geometry.
// This does not cover cargo, destructible treads or a physical capsule sweep.
test('existing stairs ascend and descend on retained supports within the step limit', () => {
  const state = stairs.create(0);
  const decks = [...stairs.route(0), ...stairs.route(1)];
  const clearance = .1;
  assert.ok(stairs.WIDTH >= 2 * stairs.R + clearance);
  let maxRise = 0, samples = 0;
  function verify(previous) {
    const pose = stairs.pose(state);
    maxRise = Math.max(maxRise, Math.abs(pose.y - previous.y));
    assert.ok(Math.abs(pose.y - previous.y) <= stairs.MAX_STEP + 1e-6);
    assert.ok(decks.some(deck => Math.abs(pose.x - deck.x) <= deck.w / 2 + 1e-6
      && Math.abs(pose.z - deck.z) <= deck.d / 2 + 1e-6
      && Math.abs(pose.y - (deck.y + deck.h)) <= 1e-6),
    'Guided foot point must have an existing deck at its actual height');
    samples++;
  }
  for (const direction of [1, -1]) {
    let arrived = false;
    for (let frame = 0; frame < 2000; frame++) {
      const previous = stairs.pose(state);
      stairs.tick(state, direction, 1 / 60);
      verify(previous);
      if (direction === 1 ? state.tier === 1 && state.s === 0 : state.tier === 0 && state.s === 0) {
        arrived = true; break;
      }
    }
    assert.ok(arrived, 'Existing route must reach the requested landing');
  }
  assert.ok(maxRise > 0 && samples > 100);
  assert.equal(state.tier, 0); assert.equal(state.s, 0);
});
