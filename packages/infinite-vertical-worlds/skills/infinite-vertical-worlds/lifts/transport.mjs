// Quintic easing keeps acceleration continuous at both landings.
export function transportPosition(path, fraction) {
  const u = Math.min(1, Math.max(0, fraction));
  return path(u ** 3 * (10 + u * (-15 + 6 * u)));
}

// A carrier on a reversible, world-space path. The world supplies the safe
// stations and handles collision, boarding input and visual attachments.
export function createTransport({ path, duration, capacity, station = 'lower' }) {
  if (typeof path !== 'function' || !Number.isFinite(duration) || duration <= 0
      || !Number.isFinite(capacity) || capacity <= 0
      || !['lower', 'upper'].includes(station)) {
    throw new TypeError('Invalid transport configuration');
  }

  let time = station === 'lower' ? 0 : duration;
  let direction = 0;
  const load = { rider: null, cargo: null };
  const totalMass = () => (load.rider?.mass ?? 0) + (load.cargo?.mass ?? 0);

  function snapshot() {
    return {
      position: transportPosition(path, time / duration),
      station,
      destination: direction > 0 ? 'upper' : direction < 0 ? 'lower' : station,
      rider: load.rider?.id ?? null,
      cargo: load.cargo?.id ?? null,
      totalMass: totalMass()
    };
  }

  function board(kind, id, mass, from) {
    if (!station || station !== from || id == null || id === load.rider?.id || id === load.cargo?.id
        || (kind !== 'rider' && kind !== 'cargo') || load[kind] !== null
        || !Number.isFinite(mass) || mass <= 0 || totalMass() + mass > capacity) return false;
    load[kind] = { id, mass };
    return true;
  }

  function depart(destination) {
    if (!station || destination === station || !['lower', 'upper'].includes(destination)) return false;
    direction = destination === 'upper' ? 1 : -1;
    station = null;
    return true;
  }

  function tick(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw new TypeError('Invalid transport time step');
    if (direction) {
      time = Math.min(duration, Math.max(0, time + dt * direction));
      if (time === (direction > 0 ? duration : 0)) {
        station = direction > 0 ? 'upper' : 'lower';
        direction = 0;
      }
    }
    return snapshot();
  }

  function unload(at, kind) {
    if (!station || station !== at) return null;
    if (kind !== undefined) {
      if ((kind !== 'rider' && kind !== 'cargo') || load[kind] === null) return null;
      const { id } = load[kind];
      load[kind] = null;
      return id;
    }
    const unloaded = { rider: load.rider?.id ?? null, cargo: load.cargo?.id ?? null };
    load.rider = load.cargo = null;
    return unloaded;
  }

  return { board, depart, tick, unload, snapshot };
}
