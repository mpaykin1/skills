import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createStairsCargo } from './stairs-cargo.mjs';
import { stairsCargoPose } from './stairs-cargo-profile.mjs';
const require = createRequire(import.meta.url), T = require('../traversal.js');

test('real stairs route carries the same cargo up and down and leaves it at the unloading tier', () => {
  const actor = T.create(0), cargo = createStairsCargo(T, actor);
  actor.liftCargoMass = 17; // Sentinel: the old lift load must never be reused.
  const initial = cargo.snapshot();
  assert.equal(initial.carried, false);
  assert.equal(cargo.load(), true);
  assert.equal(cargo.load(), false);
  assert.equal(cargo.snapshot().allowsRouteChange, false);
  for (const direction of [1, -1]) {
    let arrived = false;
    const target = actor.tier + direction;
    for (let frame = 0; frame < 3000; frame++) {
      cargo.tick(direction, 1 / 60);
      assert.deepEqual(cargo.snapshot().pose, stairsCargoPose(T.pose(actor)));
      if (actor.s > .01 && actor.s < T.LEN - .01) assert.equal(cargo.unload(), false);
      if (actor.tier === target && actor.s === 0) { arrived = true; break; }
    }
    assert.ok(arrived);
    assert.equal(cargo.unload(), true);
    assert.equal(cargo.unload(), false);
    const parked = cargo.snapshot();
    assert.equal(parked.tier, target);
    assert.equal(parked.pose.y, T.tierY(target));
    assert.equal(parked.allowsRouteChange, true);
    assert.equal(actor.liftCargoMass, 17);
    assert.equal(cargo.load(), true);
  }
  assert.equal(cargo.unload(), true);
  assert.deepEqual(cargo.snapshot(), initial);
});

test('cargo cannot be summoned from another tier, picked while moving or carried into a lift', () => {
  const actor = T.create(0), cargo = createStairsCargo(T, actor, { cargoTier: 1 });
  assert.equal(cargo.load(), false);
  const local = createStairsCargo(T, actor);
  actor.v = .01;
  assert.equal(local.load(), false);
  actor.v = 0;
  assert.equal(local.load(), true);
  actor.mode = 'lift';
  assert.equal(local.unload(), false);
  assert.throws(() => local.snapshot(), /cannot change route/);
  assert.throws(() => local.tick(1, 1 / 60), /cannot change route/);
});

test('unloaded crate stays put when the actor returns without it', () => {
  const actor = T.create(1), cargo = createStairsCargo(T, actor);
  const parked = cargo.snapshot();
  for (let frame = 0; frame < 2000; frame++) {
    cargo.tick(-1, 1 / 60);
    if (actor.tier === 0 && actor.s === 0) break;
  }
  assert.equal(actor.tier, 0);
  assert.deepEqual(cargo.snapshot(), parked);
  assert.equal(cargo.load(), false);
});
