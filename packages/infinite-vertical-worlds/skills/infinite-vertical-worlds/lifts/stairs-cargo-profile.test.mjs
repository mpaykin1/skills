import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {stairsCargoProfile as profile, stairsCargoFitsWidth, stairsCargoPose} from './stairs-cargo-profile.mjs';
const require = createRequire(import.meta.url), stairs = require('../traversal.js');

function intersects(crate, deck) {
  if (crate.y >= deck.y + deck.h - 1e-7 || crate.y + crate.height <= deck.y + 1e-7) return false;
  const u = [Math.cos(crate.yaw), Math.sin(crate.yaw)], v = [-u[1], u[0]];
  const dx = deck.x - crate.x, dz = deck.z - crate.z;
  // Exact horizontal separating axes for the carried OBB and source slab AABB.
  return [[1, 0], [0, 1], u, v].every(([x, z]) => Math.abs(dx * x + dz * z)
    < crate.width / 2 * Math.abs(u[0] * x + u[1] * z)
      + crate.depth / 2 * Math.abs(v[0] * x + v[1] * z)
      + deck.w / 2 * Math.abs(x) + deck.d / 2 * Math.abs(z) - 1e-7);
}

test('proposed carry envelope includes original crate straps and mass', () => {
  const scene = readFileSync(new URL('../scene.js', import.meta.url), 'utf8');
  const body = [...scene.matchAll(/slab\(x,yy,z,([\d.]+),([\d.]+),([\d.]+),13,13,paint/g)];
  const strap = [...scene.matchAll(/slab\(x\+strap,yy,z,([\d.]+),([\d.]+),([\d.]+),14,14,paint/g)];
  assert.equal(body.length, 1); assert.equal(strap.length, 1);
  const offsets = [...scene.matchAll(/for\(const strap of \[([-\d.,]+)\]\)slab\(x\+strap,yy,z/g)];
  assert.equal(offsets.length, 1);
  const strapReach = Math.max(...offsets[0][1].split(',').map(value => Math.abs(Number(value))));
  assert.equal(profile.width, Math.max(Number(body[0][1]), 2 * strapReach + Number(strap[0][1])));
  assert.equal(profile.height, Math.max(Number(body[0][2]), Number(strap[0][2])));
  assert.equal(profile.depth, Math.max(Number(body[0][3]), Number(strap[0][3])));
  const voyage = readFileSync(new URL('../voyage.js', import.meta.url), 'utf8');
  assert.equal(profile.mass, Number(voyage.match(/setLiftCargo\(s\.route,loaded\?0:([\d.]+)\)/)[1]));
});

test('carry envelope fits rotations and sampled stair geometry; unsafe proposals fail', () => {
  assert.equal(stairsCargoFitsWidth(stairs.WIDTH, stairs.R), true);
  assert.equal(stairsCargoFitsWidth(stairs.WIDTH, stairs.R, {...profile, forward: .45}), false);
  for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 180) {
    for (const x of [profile.forward - profile.width / 2, profile.forward + profile.width / 2])
      for (const z of [-profile.depth / 2, profile.depth / 2]) {
        assert.ok(Math.abs(x * Math.cos(angle) - z * Math.sin(angle)) <= (stairs.WIDTH - profile.clearance) / 2);
      }
  }
  const decks = [...stairs.route(0), ...stairs.route(1)];
  for (let distance = 0; distance <= stairs.LEN; distance += .05) {
    const actor = stairs.stairs(0, distance);
    for (let rotation = 0; rotation < 2 * Math.PI; rotation += Math.PI / 12) {
      const crate = stairsCargoPose({...actor, yaw: rotation});
      assert.equal(decks.some(deck => intersects(crate, deck)), false, 'Sampled carried crate intersects a source tread');
    }
  }
  const low = stairsCargoPose(stairs.stairs(0, .1), {...profile, bottom: .1});
  assert.equal(decks.some(deck => intersects(low, deck)), true, 'Negative control must collide with a riser');
});
