import assert from 'node:assert/strict';
import {createWaterLift, waterLiftProfile} from './water-lift.mjs';
const config = {lower:[0,0,0],upper:[0,8,0],duration:30,capacity:150,cageMass:60,
  friction:40,head:4,flow:.1,efficiency:.7,drumRadius:.2,gearRatio:4,reservePower:1500,brakeForce:3000,brakePower:1500,brakeEnergy:20000};
const occupants = {rider:{id:'hero',mass:80,station:'lower'},cargo:{id:'crate',mass:55,station:'lower'}};
const lift = createWaterLift(config, occupants);
assert.equal(lift.board('rider'),true);
assert.equal(lift.board('cargo'),true);
assert.equal(lift.depart('upper'),true);
assert.equal(lift.unload('cargo'),false);
const moving=lift.tick(10);
assert.ok(moving.position[1]>0 && moving.position[1]<8);
lift.setFlow(0);
assert.deepEqual(lift.snapshot().position,moving.position,'switching power does not teleport the carrier');
const coasting = lift.tick(.5);
assert.ok(coasting.position[1] > moving.position[1]);
assert.ok(coasting.driveScale > 0 && coasting.driveScale < 1);
const stopped = lift.tick(.5);
assert.equal(stopped.driveScale,0);
assert.deepEqual(lift.tick(100).position,stopped.position,'brake holds after a smooth coast');
assert.equal(lift.snapshot().brake,true);
lift.useReserve(true);
assert.deepEqual(lift.tick(21).position,[0,8,0],'independent reserve completes the interrupted ascent');
assert.equal(lift.unload('rider'),true);
assert.equal(lift.unload('cargo'),true);
assert.equal(lift.snapshot().cargoStation,'upper');
assert.equal(lift.board('rider'),true);
assert.equal(lift.board('cargo'),true);
assert.equal(lift.depart('lower'),true);
assert.equal(lift.tick(30).station,'lower');
assert.equal(lift.unload('cargo'),true);
assert.equal(lift.unload('rider'),true);
assert.equal(lift.snapshot().drumAngle,0);
assert.equal(lift.snapshot().wheelAngle,0);
assert.equal(lift.beginRiderTransfer(5),true);
lift.useReserve(false);
lift.tick(5);
assert.equal(lift.snapshot().riderStation,'upper','escape ladder remains independent of stopped drive');
assert.equal(lift.depart('upper'),false,'no departure without sufficient drive');
assert.throws(()=>lift.setFlow(-1),TypeError);
assert.throws(()=>lift.tick(NaN),TypeError);
assert.throws(()=>createWaterLift({...config,reservePower:1},occupants),RangeError);
assert.throws(()=>waterLiftProfile({...config,height:8,efficiency:2}),TypeError);
console.log('Water lift: loaded return, power loss, reserve recovery, independent escape and input guards PASS');

const whole = createWaterLift(config,occupants), split = createWaterLift(config,occupants);
for (const test of [whole,split]) { test.depart('upper'); test.tick(5); test.setFlow(0); }
whole.tick(1);
for (let i=0;i<100;i++) split.tick(.01);
assert.ok(Math.abs(whole.snapshot().position[1]-split.snapshot().position[1]) < 1e-10,
  'braking integration is independent of frame partition');

// Power can change again while the drive is still ramping. Neither a
// reserve takeover nor another outage should jump the current speed.
const interrupted = createWaterLift(config,occupants);
assert.equal(interrupted.board('rider'),true);
assert.equal(interrupted.board('cargo'),true);
assert.equal(interrupted.depart('upper'),true);
interrupted.tick(9);
interrupted.setFlow(0);
const slowing = interrupted.tick(.25);
interrupted.useReserve(true);
assert.equal(interrupted.snapshot().driveScale,slowing.driveScale);
assert.deepEqual(interrupted.snapshot().position,slowing.position);
const accelerating = interrupted.tick(.25);
assert.ok(accelerating.driveScale > slowing.driveScale);
interrupted.useReserve(false);
assert.equal(interrupted.snapshot().driveScale,accelerating.driveScale);
assert.deepEqual(interrupted.snapshot().position,accelerating.position);
const held = interrupted.tick(1);
assert.equal(held.driveScale,0);
assert.ok(held.position[1] > accelerating.position[1] && held.position[1] < 8);
assert.deepEqual(interrupted.tick(3).position,held.position);
interrupted.useReserve(true);
assert.equal(interrupted.tick(30).station,'upper');
assert.equal(interrupted.unload('rider'),true);
assert.equal(interrupted.unload('cargo'),true);
console.log('Water lift: interrupted braking and recovery PASS');

const rated=waterLiftProfile({...config,height:8});
assert.ok(rated.requiredBrakeEnergy > (config.capacity+config.cageMass)*9.81*8);
for (const [key,limit] of [['brakeForce',rated.requiredBrakeForce],['brakePower',rated.requiredBrakePower],['brakeEnergy',rated.requiredBrakeEnergy]]) {
  assert.throws(()=>createWaterLift({...config,[key]:limit*.99},occupants),RangeError,key+' rejects undersized brake');
}
assert.throws(()=>createWaterLift({...config,brakeForce:undefined},occupants),TypeError);
console.log('Water lift brake: static holding force, peak power and full descent energy ratings PASS');

const ratedDescent = createWaterLift(config, occupants);
assert.equal(ratedDescent.board('rider'), true);
assert.equal(ratedDescent.board('cargo'), true);
assert.equal(ratedDescent.depart('upper'), true);
assert.equal(ratedDescent.tick(config.duration).station, 'upper');
assert.equal(ratedDescent.depart('lower'), true);
const descending = ratedDescent.tick(config.duration / 2);
ratedDescent.setFlow(0);
const brakingDescent = ratedDescent.tick(.5);
assert.equal(brakingDescent.braking, true);
assert.ok(brakingDescent.position[1] < descending.position[1]);
const heldDescent = ratedDescent.tick(.5);
assert.equal(heldDescent.driveScale, 0);
assert.ok(heldDescent.position[1] > config.lower[1]);
assert.deepEqual(ratedDescent.tick(10).position, heldDescent.position);
ratedDescent.useReserve(true);
assert.equal(ratedDescent.tick(config.duration).station, 'lower');
assert.equal(ratedDescent.unload('rider'), true);
assert.equal(ratedDescent.unload('cargo'), true);
console.log('Water lift: loaded descent brakes and resumes on reserve PASS');

const thermal = createWaterLift({...config, brakeCoolingPower: 200}, occupants);
assert.equal(thermal.board('rider'), true);
assert.equal(thermal.board('cargo'), true);
const descentHeat = (config.cageMass + occupants.rider.mass + occupants.cargo.mass) * 9.81 * 8;
for (let trip = 1; trip <= 2; trip++) {
  assert.equal(thermal.depart('upper'), true);
  thermal.tick(config.duration);
  assert.equal(thermal.depart('lower'), true);
  for (let second = 0; second < config.duration; second++) thermal.tick(1);
  assert.ok(Math.abs(thermal.snapshot().brakeHeat - trip * descentHeat) < 1e-8);
}
assert.ok(thermal.snapshot().brakeThermalHeadroom < 0, 'repeated descents can exhaust the heat budget');
const lowerHeat = thermal.tick(60);
assert.ok(Math.abs(lowerHeat.brakeHeat - (2 * descentHeat - 12000)) < 1e-8);
assert.ok(lowerHeat.brakeThermalHeadroom > 0, 'dwell restores thermal headroom');
assert.equal(thermal.tick(1000).brakeHeat, 0, 'the brake cannot cool below ambient');
assert.equal(thermal.snapshot().brakeThermalHeadroom, config.brakeEnergy);
assert.throws(() => createWaterLift({...config, brakeCoolingPower: -1}, occupants), TypeError);

const heldThermal = createWaterLift({...config, brakeCoolingPower: 200}, occupants);
assert.equal(heldThermal.depart('upper'), true);
heldThermal.tick(config.duration);
assert.equal(heldThermal.depart('lower'), true);
heldThermal.tick(10);
heldThermal.setFlow(0);
const heldHot = heldThermal.tick(1);
const heldCool = heldThermal.tick(2);
assert.deepEqual(heldCool.position, heldHot.position);
assert.ok(Math.abs(heldCool.brakeHeat - (heldHot.brakeHeat - 400)) < 1e-8);
console.log('Water lift brake: heat accumulates on loaded descents and dissipates while stopped PASS');

const ascentBrake = createWaterLift(config, occupants);
assert.equal(ascentBrake.board('rider'), true);
assert.equal(ascentBrake.board('cargo'), true);
ascentBrake.setFlow(0);
assert.equal(ascentBrake.snapshot().brakeHeat, 0, 'a stationary power cut cannot heat the brake');
ascentBrake.setFlow(config.flow);
ascentBrake.tick(1);
assert.equal(ascentBrake.depart('upper'), true);
ascentBrake.tick(config.duration / 2);
ascentBrake.setFlow(0);
const loadedMass = config.cageMass + occupants.rider.mass + occupants.cargo.mass;
const heatBound = .5 * loadedMass * rated.peakSpeed ** 2;
assert.equal(ascentBrake.snapshot().brakeHeat, heatBound);
ascentBrake.setFlow(0);
ascentBrake.tick(1);
assert.equal(ascentBrake.snapshot().brakeHeat, heatBound, 'repeated off commands do not add heat');
ascentBrake.useReserve(true);
ascentBrake.tick(.5);
const partialSpeed = ascentBrake.snapshot().driveScale * rated.peakSpeed;
ascentBrake.useReserve(false);
assert.equal(ascentBrake.snapshot().brakeHeat, heatBound + .5 * loadedMass * partialSpeed ** 2);
ascentBrake.useReserve(true);
assert.equal(ascentBrake.tick(config.duration).station, 'upper');
assert.ok(Math.abs(brakingDescent.brakeHeat - loadedMass * 9.81 * (config.upper[1] - brakingDescent.position[1])) < 1e-8,
  'a descent already budgets lost potential energy');
console.log('Water lift brake: uphill outages reserve kinetic heat once, including loss of reserve power PASS');

const guarded = createWaterLift({...config, brakeCoolingPower: 200, enforceBrakeBudget: true}, occupants);
assert.equal(guarded.board('rider'), true);
assert.equal(guarded.board('cargo'), true);
assert.equal(guarded.depart('upper'), true);
assert.equal(guarded.tick(config.duration).station, 'upper');
assert.equal(guarded.depart('lower'), true);
assert.equal(guarded.tick(config.duration).station, 'lower');
assert.equal(guarded.depart('upper'), true);
assert.equal(guarded.tick(config.duration).station, 'upper');
assert.equal(guarded.snapshot().brakeCooling, true, 'a second descent needs a cool brake');
assert.equal(guarded.depart('lower'), false);
assert.equal(guarded.unload('rider'), true);
assert.equal(guarded.beginRiderTransfer(4), true, 'the escape ladder remains available');
assert.equal(guarded.tick(4).riderStation, 'lower');
assert.equal(guarded.snapshot().brakeCooling, true, 'the remaining cargo still needs more cooling');
assert.equal(guarded.tick(60).brakeCooling, false);
assert.equal(guarded.depart('lower'), true);
assert.equal(guarded.tick(config.duration / 2).brakeCooling, false, 'the gate does not interrupt motion');
assert.equal(guarded.tick(config.duration).station, 'lower');
assert.equal(guarded.unload('cargo'), true);
console.log('Water lift brake: hot departures are held at the landing while the escape stays available PASS');
