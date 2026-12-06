import { createTransport } from './transport.mjs';

// Keep track of the two places where unloaded occupants can wait. The carrier
// can travel empty to collect an occupant left at the other end.
export function createStationTransport(configuration, initialOccupants) {
  const carrier = createTransport(configuration);
  const occupants = {
    rider: { ...initialOccupants.rider },
    cargo: { ...initialOccupants.cargo }
  };

  let riderTransfer = null;

  function snapshot() {
    return {
      ...carrier.snapshot(),
      riderStation: occupants.rider.station,
      cargoStation: occupants.cargo.station,
      ...(riderTransfer && { riderTransfer: { ...riderTransfer } })
    };
  }

  function board(kind) {
    if (!Object.hasOwn(occupants, kind)) return false;
    const occupant = occupants[kind];
    if (!occupant.station || !carrier.board(kind, occupant.id, occupant.mass, occupant.station)) {
      return false;
    }
    occupant.station = null;
    return true;
  }

  function unload(kind) {
    if (!Object.hasOwn(occupants, kind)) return false;
    const { station } = carrier.snapshot();
    if (carrier.unload(station, kind) === null) return false;
    occupants[kind].station = station;
    return true;
  }

  function beginRiderTransfer(duration) {
    const from = occupants.rider.station;
    if ((from !== 'lower' && from !== 'upper') || !Number.isFinite(duration) || duration <= 0) return false;
    riderTransfer = { from, to: from === 'lower' ? 'upper' : 'lower', duration, elapsed: 0 };
    occupants.rider.station = null;
    return true;
  }

  function tick(dt, carrierTime = dt) {
    if (!Number.isFinite(dt) || dt < 0) throw new TypeError('Invalid station time step');
    carrier.tick(carrierTime);
    if (riderTransfer) {
      riderTransfer.elapsed += dt;
      if (riderTransfer.elapsed >= riderTransfer.duration) {
        occupants.rider.station = riderTransfer.to;
        riderTransfer = null;
      }
    }
    return snapshot();
  }

  return { board, unload, depart: carrier.depart, beginRiderTransfer, tick, snapshot };
}
