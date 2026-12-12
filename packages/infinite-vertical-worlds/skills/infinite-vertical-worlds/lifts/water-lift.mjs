import { createStationTransport } from './station-transport.mjs';

// Conservative power envelope for the existing quintic carrier path.
// SI units. 1.875 and 10/sqrt(3) bound its velocity and acceleration.
export function waterLiftProfile({height, duration, capacity, cageMass, friction, head, flow, efficiency, driveSeconds = 1}) {
  for (const value of [height, duration, capacity, cageMass, head, efficiency, driveSeconds]) {
    if (!Number.isFinite(value) || value <= 0) throw new TypeError('Invalid water lift profile');
  }
  if (efficiency > 1 || !Number.isFinite(flow) || flow < 0 || !Number.isFinite(friction) || friction < 0)
    throw new TypeError('Invalid water lift losses or flow');
  const peakSpeed = 1.875 * height / duration;
  const peakAcceleration = 10 / Math.sqrt(3) * height / duration ** 2 + peakSpeed * 1.875 / driveSeconds;
  const requiredPower = ((capacity + cageMass) * (9.81 + peakAcceleration) + friction) * peakSpeed;
  const requiredBrakeForce = (capacity + cageMass) * (9.81 + peakAcceleration);
  const requiredBrakePower = requiredBrakeForce * peakSpeed;
  // Conservative full descent plus the maximum kinetic energy: no regeneration assumed.
  const requiredBrakeEnergy = (capacity + cageMass) * (9.81 * height + .5 * peakSpeed ** 2);
  return {peakSpeed, peakAcceleration, requiredPower, requiredBrakeForce, requiredBrakePower, requiredBrakeEnergy, waterPower: 1000 * 9.81 * flow * head * efficiency};
}

// A controller only: scene integration must provide the wheel, drum, rope,
// brake, safe landings and independent escape ladder before release.
export function createWaterLift(configuration, occupants) {
  const {lower, upper, drumRadius, gearRatio, reservePower, brakeForce, brakePower, brakeEnergy,
    brakeCoolingPower = 0, enforceBrakeBudget = false, ...profile} = configuration;
  if (!Array.isArray(lower) || !Array.isArray(upper) || lower.length !== 3 || upper.length !== 3
      || ![...lower, ...upper].every(Number.isFinite) || upper[1] <= lower[1]
      || lower[0] !== upper[0] || lower[2] !== upper[2]
      || ![drumRadius, gearRatio, reservePower, brakeForce, brakePower, brakeEnergy].every(v => Number.isFinite(v) && v > 0))
    throw new TypeError('Invalid water lift path or drive');
  if (!Number.isFinite(brakeCoolingPower) || brakeCoolingPower < 0 || typeof enforceBrakeBudget !== 'boolean')
    throw new TypeError('Invalid brake thermal configuration');
  const height = upper[1] - lower[1];
  let power = waterLiftProfile({...profile, height});
  if (brakeForce < power.requiredBrakeForce || brakePower < power.requiredBrakePower || brakeEnergy < power.requiredBrakeEnergy)
    throw new RangeError('Brake cannot hold and stop the rated descent');
  if (reservePower < power.requiredPower) throw new RangeError('Reserve drive cannot recover the rated load');
  const carrier = createStationTransport({
    path: u => [lower[0], lower[1] + height * u, lower[2]],
    duration: profile.duration, capacity: profile.capacity
  }, occupants);
  let reserve = false;
  let brakeHeat = 0;
  let previousHeight = lower[1];
  const powered = () => (reserve ? reservePower : power.waterPower) >= power.requiredPower;
  const driveSeconds = profile.driveSeconds ?? 1;
  const smooth = u => u ** 3 * (10 + u * (-15 + 6 * u));
  const integral = u => u ** 4 * (2.5 + u * (-3 + u));
  let target = powered() ? 1 : 0, from = target, elapsed = driveSeconds;
  const scale = () => from + (target - from) * smooth(Math.min(1, elapsed / driveSeconds));
  function updateDrive() {
    const next = powered() ? 1 : 0;
    if (next === target) return;
    from = scale();
    if (next === 0 && from > 0 && previousHeight > lower[1] && previousHeight < upper[1]) {
      const state = carrier.snapshot();
      if (state.destination === 'upper') {
        // The profile bounds carrier speed. Charge that upper bound once
        // when braking begins, including a loss of the reserve drive.
        const speedBound = power.peakSpeed * from;
        brakeHeat += .5 * (profile.cageMass + state.totalMass) * speedBound ** 2;
      }
    }
    target = next;
    elapsed = 0;
  }
  function driveTime(dt) {
    const remaining = Math.min(dt, Math.max(0, driveSeconds - elapsed));
    const a = elapsed / driveSeconds, b = (elapsed + remaining) / driveSeconds;
    const time = from * remaining + (target - from) * driveSeconds * (integral(b) - integral(a));
    elapsed += remaining;
    return time + target * (dt - remaining);
  }
  function needsCooling(state) {
    if (!enforceBrakeBudget || !state.station) return false;
    const descentHeight = state.station === 'upper' ? height : 0;
    const energy = (profile.cageMass + state.totalMass) * (9.81 * descentHeight + .5 * power.peakSpeed ** 2);
    return brakeHeat + energy > brakeEnergy;
  }
  function snapshot(state = carrier.snapshot()) {
    const drumAngle = (state.position[1] - lower[1]) / drumRadius;
    return {...state, ...power, drumAngle, wheelAngle: drumAngle / gearRatio,
      brakeHeat, brakeThermalHeadroom: brakeEnergy - brakeHeat, brakeCooling: needsCooling(state),
      reserve, driveScale: scale(), braking: target === 0 && scale() > 0, brake: Boolean(state.station) || target === 0};
  }
  return {
    board: carrier.board, unload: carrier.unload, beginRiderTransfer: carrier.beginRiderTransfer,
    depart(destination) { return powered() && !needsCooling(carrier.snapshot()) && carrier.depart(destination); },
    setFlow(flow) { power = waterLiftProfile({...profile, height, flow}); updateDrive(); },
    useReserve(enabled) {
      if (typeof enabled !== 'boolean') throw new TypeError('Reserve switch must be boolean');
      reserve = enabled; updateDrive();
    },
    tick(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw new TypeError('Invalid water lift time step');
      const after = carrier.tick(dt, driveTime(dt));
      const drop = previousHeight - after.position[1];
      previousHeight = after.position[1];
      // Budget all lost potential energy as heat. Only cool during a tick
      // with no travel, so a tick spanning arrival cannot overcount cooling.
      if (drop > 0) brakeHeat += (profile.cageMass + after.totalMass) * 9.81 * drop;
      if (drop === 0) brakeHeat = Math.max(0, brakeHeat - brakeCoolingPower * dt);
      return snapshot(after);
    },
    snapshot() { return snapshot(); }
  };
}
