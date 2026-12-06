import { createStationTransport } from './station-transport.mjs';

// Conservative power envelope for the existing quintic carrier path.
// SI units. 1.875 and 10/sqrt(3) bound its velocity and acceleration.
export function waterLiftProfile({height, duration, capacity, cageMass, friction, head, flow, efficiency}) {
  for (const value of [height, duration, capacity, cageMass, head, efficiency]) {
    if (!Number.isFinite(value) || value <= 0) throw new TypeError('Invalid water lift profile');
  }
  if (efficiency > 1 || !Number.isFinite(flow) || flow < 0 || !Number.isFinite(friction) || friction < 0)
    throw new TypeError('Invalid water lift losses or flow');
  const peakSpeed = 1.875 * height / duration;
  const peakAcceleration = 10 / Math.sqrt(3) * height / duration ** 2;
  const requiredPower = ((capacity + cageMass) * (9.81 + peakAcceleration) + friction) * peakSpeed;
  return {peakSpeed, peakAcceleration, requiredPower, waterPower: 1000 * 9.81 * flow * head * efficiency};
}

// A controller only: scene integration must provide the wheel, drum, rope,
// brake, safe landings and independent escape ladder before release.
export function createWaterLift(configuration, occupants) {
  const {lower, upper, drumRadius, gearRatio, reservePower, ...profile} = configuration;
  if (!Array.isArray(lower) || !Array.isArray(upper) || lower.length !== 3 || upper.length !== 3
      || ![...lower, ...upper].every(Number.isFinite) || upper[1] <= lower[1]
      || lower[0] !== upper[0] || lower[2] !== upper[2]
      || ![drumRadius, gearRatio, reservePower].every(v => Number.isFinite(v) && v > 0))
    throw new TypeError('Invalid water lift path or drive');
  const height = upper[1] - lower[1];
  let power = waterLiftProfile({...profile, height});
  if (reservePower < power.requiredPower) throw new RangeError('Reserve drive cannot recover the rated load');
  const carrier = createStationTransport({
    path: u => [lower[0], lower[1] + height * u, lower[2]],
    duration: profile.duration, capacity: profile.capacity
  }, occupants);
  let reserve = false;
  const powered = () => (reserve ? reservePower : power.waterPower) >= power.requiredPower;
  function snapshot() {
    const state = carrier.snapshot();
    const drumAngle = (state.position[1] - lower[1]) / drumRadius;
    return {...state, ...power, drumAngle, wheelAngle: drumAngle / gearRatio,
      reserve, brake: Boolean(state.station) || !powered()};
  }
  return {
    board: carrier.board, unload: carrier.unload, beginRiderTransfer: carrier.beginRiderTransfer,
    depart(destination) { return powered() && carrier.depart(destination); },
    setFlow(flow) { power = waterLiftProfile({...profile, height, flow}); },
    useReserve(enabled) {
      if (typeof enabled !== 'boolean') throw new TypeError('Reserve switch must be boolean');
      reserve = enabled;
    },
    tick(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw new TypeError('Invalid water lift time step');
      carrier.tick(dt, powered() ? dt : 0);
      return snapshot();
    },
    snapshot
  };
}
