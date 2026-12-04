// The automatic NPC ride uses the same carrier as a player-commanded lift.
// Advance across scheduled departures and arrivals, including dropped frames.
const cageRide = (() => {
  const duration = 5.5;
  const dwell = 3;
  const leg = duration + dwell;
  const departures = [[dwell, 'upper'], [leg + dwell, 'lower']];
  // Gauge pressure in Pa. Reserve force for friction and the empty cage.
  const pressure = 180000;
  const pistonRadius = 0.095;
  const capacity = Math.floor((pressure * Math.PI * pistonRadius ** 2 - 2800) / 9.81);
  let carrier;
  let phase = 0;

  function reset() {
    carrier = createTransport({
      path: u => [CAGE_X, mix(CAGE_LO, CAGE_HI, u), CAGE_Z],
      duration,
      capacity
    });
    carrier.board('rider', 'lantern-passenger', 80, 'lower');
    phase = 0;
  }

  return function ride(time) {
    const next = time % (2 * leg);
    if (!carrier || next < phase) reset();
    for (const [start, target] of departures) {
      if (next >= start && phase < start) {
        carrier.tick(start - phase);
        carrier.depart(target);
        phase = start;
      }
    }
    const state = carrier.tick(next - phase);
    phase = next;
    return state;
  };
})();

function steamCageMeshes() {
  const housing = [];
  const slider = [];
  const x = CAGE_X + 1.42;
  const bottom = CAGE_LO - 1.25;
  const top = CAGE_HI + 1.6;
  const saved = mesh;
  mesh = housing;
  limb([x, bottom, CAGE_Z], [x, top, CAGE_Z], .34, .27, 'rockDark');
  for (let y = bottom; y < top; y += 2.15) {
    limb([x, y, CAGE_Z], [x, Math.min(y + .13, top), CAGE_Z], .37, .37, 'gold');
  }
  limb([x, bottom + .5, CAGE_Z], [x + .85, bottom + .5, CAGE_Z], .1, .1, 'gold');
  ell(x + .85, bottom + .93, CAGE_Z, .37, .48, .37, 'rockDark');
  limb([x + .85, bottom + 1.2, CAGE_Z], [x + .85, bottom + 1.75, CAGE_Z], .12, .09, 'gold');
  mesh = slider;
  limb([.77, .13, 0], [1.42, .13, 0], .12, .12, 'gold');
  limb([1.42, -.13, 0], [1.42, .39, 0], .43, .41, 'gold');
  mesh = saved;
  return { housing, slider };
}

function steamCageView() {
  if (ST.seg.n !== 'descent') return [0];
  const weight = smooth((ST.seg.s - 6) / 4) * (1 - smooth((ST.seg.s - 16) / 5));
  return [weight, [-13, 11, -14], [CAGE_X, (CAGE_LO + CAGE_HI) / 2 + .5, CAGE_Z]];
}
