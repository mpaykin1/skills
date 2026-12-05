import { createTransport } from './transport.mjs';

// Keep track of the two places where unloaded occupants can wait. The carrier
// can travel empty to collect an occupant left at the other end.
export function createStationTransport(configuration, initialOccupants) {
  const carrier = createTransport(configuration);
  const occupants = {
    rider: { ...initialOccupants.rider },
    cargo: { ...initialOccupants.cargo }
  };

  function snapshot() {
    return {
      ...carrier.snapshot(),
      riderStation: occupants.rider.station,
      cargoStation: occupants.cargo.station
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

  function tick(dt) {
    carrier.tick(dt);
    return snapshot();
  }

  return { board, unload, depart: carrier.depart, tick, snapshot };
}
