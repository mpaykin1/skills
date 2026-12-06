import { createTransport, lockGateCanOpen } from './transport.mjs';

export function createLockTransport({ lowerLevel, upperLevel, duration, capacity, station = 'lower' }) {
  if (!Number.isFinite(lowerLevel) || !Number.isFinite(upperLevel) || upperLevel <= lowerLevel) {
    throw new TypeError('Invalid lock levels');
  }
  const levels = { lower: lowerLevel, upper: upperLevel };
  const carrier = createTransport({
    path: fraction => lowerLevel + (upperLevel - lowerLevel) * fraction,
    duration,
    capacity,
    station
  });
  let gate = null;

  function snapshot() {
    return { ...carrier.snapshot(), gate };
  }

  function openGate(at) {
    const current = carrier.snapshot();
    if (!current.station || current.station !== at
      || !lockGateCanOpen(current.position, levels[at], Number(gate !== null && gate !== at))) return false;
    gate = at;
    return true;
  }

  return {
    openGate,
    closeGate() { gate = null; },
    board(kind, id, mass, from) {
      return gate === from && carrier.board(kind, id, mass, from);
    },
    depart(to) {
      return gate === null && carrier.depart(to);
    },
    tick(dt) {
      carrier.tick(dt);
      return snapshot();
    },
    unload(at, kind) {
      return gate === at ? carrier.unload(at, kind) : null;
    },
    snapshot
  };
}
