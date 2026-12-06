import assert from 'node:assert/strict';
import { createTransport, lockGateCanOpen } from './transport.mjs';
import { createLockTransport } from './lock-transport.mjs';
import { createStationTransport } from './station-transport.mjs';

const lift = createTransport({ path: t => [2 * t, 18 * t, -6], duration: 10, capacity: 140 });
assert.equal(lift.board('rider', 'hero', 85, 'upper'), false);
assert.equal(lift.board('rider', 'hero', 85, 'lower'), true);
assert.equal(lift.board('cargo', 'crate', 60, 'lower'), false);
assert.equal(lift.board('cargo', 'crate', 20, 'lower'), true);
assert.equal(lift.depart('upper'), true);
assert.equal(lift.unload('lower'), null);
assert.equal(lift.depart('lower'), false);

for (const [target, direction] of [['upper', 1], ['lower', -1]]) {
  let previous = lift.snapshot().position[1];
  for (let frame = 0; frame < 600; frame++) {
    const { position, station, destination, rider, cargo } = lift.tick(1 / 60);
    assert.ok(direction * (position[1] - previous) >= -1e-10);
    assert.ok(Math.abs(position[1] - previous) < 0.06);
    assert.equal(destination, target);
    assert.equal(rider, 'hero');
    assert.equal(cargo, 'crate');
    assert.equal(station, frame === 599 ? target : null);
    previous = position[1];
  }
  assert.equal(lift.tick(0).station, target);
  if (target === 'upper') assert.equal(lift.depart('lower'), true);
}
assert.deepEqual(lift.snapshot().position, [0, 0, -6]);
assert.deepEqual(lift.unload('lower'), { rider: 'hero', cargo: 'crate' });
assert.equal(lift.snapshot().totalMass, 0);

assert.equal(lift.board('rider', 'hero', 85, 'lower'), true);
assert.equal(lift.board('cargo', 'crate', 20, 'lower'), true);
assert.equal(lift.depart('upper'), true);
assert.equal(lift.unload('lower', 'cargo'), null);
assert.equal(lift.tick(10).station, 'upper');
assert.equal(lift.unload('lower', 'cargo'), null);
assert.equal(lift.unload('upper', 'cargo'), 'crate');
assert.equal(lift.unload('upper', 'cargo'), null);
assert.equal(lift.snapshot().totalMass, 85);
assert.equal(lift.board('cargo', 'stone', 55, 'upper'), true);
assert.equal(lift.unload('upper', 'rider'), 'hero');
assert.equal(lift.depart('lower'), true);
assert.equal(lift.tick(10).station, 'lower');
assert.deepEqual(lift.unload('lower'), { rider: null, cargo: 'stone' });
console.log('IVW transport: passenger and cargo round trip, load limits and station locks pass');

const shuttle = createStationTransport({
  path: u => [0, u * 8, 0],
  duration: 4,
  capacity: 130
}, {
  rider: { id: 'hero', mass: 80, station: 'lower' },
  cargo: { id: 'supply', mass: 40, station: 'lower' }
});
assert.equal(shuttle.board('rider'), true);
assert.equal(shuttle.board('cargo'), true);
assert.equal(shuttle.depart('upper'), true);
assert.deepEqual(shuttle.tick(2), {
  position: [0, 4, 0], station: null, destination: 'upper',
  rider: 'hero', cargo: 'supply', totalMass: 120, riderStation: null, cargoStation: null
});
assert.equal(shuttle.unload('rider'), false);
assert.equal(shuttle.tick(2).station, 'upper');
assert.equal(shuttle.unload('cargo'), true);
assert.equal(shuttle.depart('lower'), true);
assert.deepEqual(shuttle.tick(4), {
  position: [0, 0, 0], station: 'lower', destination: 'lower',
  rider: 'hero', cargo: null, totalMass: 80, riderStation: null, cargoStation: 'upper'
});
assert.equal(shuttle.board('cargo'), false);
assert.equal(shuttle.unload('rider'), true);
assert.equal(shuttle.depart('upper'), true);
assert.equal(shuttle.tick(4).station, 'upper');
assert.equal(shuttle.board('cargo'), true);
assert.equal(shuttle.depart('lower'), true);
assert.equal(shuttle.tick(4).station, 'lower');
assert.equal(shuttle.unload('cargo'), true);
assert.equal(shuttle.snapshot().cargoStation, 'lower');
assert.equal(shuttle.snapshot().riderStation, 'lower');
console.log('IVW stations: loaded ascent, separate unloading, empty return and cargo recovery pass');

const bypass = createStationTransport({ path: t => [0, 8 * t, 0], duration: 4, capacity: 130 }, {
  rider: { id: 'hero', mass: 80, station: 'lower' },
  cargo: { id: 'supply', mass: 40, station: 'lower' }
});
assert.equal(bypass.beginRiderTransfer(0), false);
assert.equal(bypass.board('cargo'), true);
assert.equal(bypass.depart('upper'), true);
assert.equal(bypass.beginRiderTransfer(2), true);
assert.equal(bypass.beginRiderTransfer(2), false);
assert.equal(bypass.board('rider'), false);
assert.deepEqual(bypass.tick(1).riderTransfer, { from: 'lower', to: 'upper', duration: 2, elapsed: 1 });
assert.equal(bypass.unload('rider'), false);
assert.equal(bypass.tick(1).riderStation, 'upper');
assert.equal(bypass.snapshot().cargo, 'supply');
assert.equal(bypass.snapshot().station, null);
assert.equal(bypass.tick(2).station, 'upper');
assert.equal(bypass.board('rider'), true);
assert.equal(bypass.beginRiderTransfer(2), false);
assert.equal(bypass.unload('rider'), true);
assert.equal(bypass.beginRiderTransfer(2), true);
assert.equal(bypass.tick(2).riderStation, 'lower');
assert.equal(bypass.snapshot().cargo, 'supply');
assert.equal(bypass.snapshot().station, 'upper');
console.log('IVW ladder: rider transfers both ways independently of the cage and cargo');

await import('../world.js');
const { default: traversal } = await import('../traversal.js');
const dock = traversal.create(0);
assert.equal(traversal.setLiftCargo(dock, 10), false);
assert.equal(traversal.switchRoute(dock, 'lift'), true);
dock.s = traversal.LINK;
assert.equal(traversal.switchRoute(dock, 'lift'), true);
assert.equal(traversal.setLiftCargo(dock, -1), false);
assert.equal(traversal.setLiftCargo(dock, Infinity), false);

const { available, required } = traversal.liftPower(0);
assert.ok(available > required);
const payload = (available - required) / (globalThis.VerticalWorld.G * traversal.LSPEED);
assert.equal(traversal.setLiftCargo(dock, payload * 1.1), true);
traversal.tick(dock, 1, 1 / 60);
assert.equal(dock.liftTarget, traversal.tierY(0));

const cargo = payload * 0.9;
assert.equal(traversal.setLiftCargo(dock, cargo), true);
traversal.tick(dock, 1, 1 / 60);
assert.equal(dock.liftTarget, traversal.tierY(1));
assert.equal(traversal.setLiftCargo(dock, 0), false);
for (let frame = 0; frame < 1200; frame++) traversal.tick(dock, 1, 1 / 60);
assert.equal(dock.tier, 1);
assert.equal(dock.liftCargoMass, cargo);
for (let frame = 0; frame < 1200; frame++) traversal.tick(dock, -1, 1 / 60);
assert.equal(dock.tier, 0);
assert.equal(dock.liftCargoMass, cargo);
assert.equal(traversal.setLiftCargo(dock, 0), true);
console.log('IVW physical lift: overload blocks departure, cargo travels both ways and unloads at the landing');

// Gate interlocks hold during both loaded journeys and release at equal levels.
assert.equal(lockGateCanOpen(3, 3, 1), false);
assert.equal(lockGateCanOpen(2.9, 3, 0), false);
assert.equal(lockGateCanOpen(3, 3, 0), true);
const waterLock = createLockTransport({ lowerLevel: 0, upperLevel: 3, duration: 6, capacity: 140 });
assert.equal(waterLock.openGate('upper'), false);
assert.equal(waterLock.board('rider', 'hero', 80, 'lower'), false);
assert.equal(waterLock.openGate('lower'), true);
assert.equal(waterLock.board('rider', 'hero', 80, 'lower'), true);
assert.equal(waterLock.board('cargo', 'cargo', 40, 'lower'), true);
for (const [from, to, level] of [['lower', 'upper', 3], ['upper', 'lower', 0]]) {
  assert.equal(waterLock.depart(to), false);
  waterLock.closeGate();
  assert.equal(waterLock.depart(to), true);
  const mid = waterLock.tick(3);
  assert.equal(mid.position, 1.5);
  assert.equal(mid.gate, null);
  assert.equal(waterLock.openGate(from), false);
  assert.equal(waterLock.openGate(to), false);
  assert.equal(waterLock.unload(to, 'cargo'), null);
  assert.equal(waterLock.tick(3).position, level);
  assert.equal(waterLock.openGate(to), true);
}
assert.deepEqual(waterLock.unload('lower'), { rider: 'hero', cargo: 'cargo' });
console.log('IVW lock: loaded round trip, matched water levels and gate interlocks pass');
