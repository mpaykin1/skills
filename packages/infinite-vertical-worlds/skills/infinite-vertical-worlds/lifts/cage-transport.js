// The automatic NPC ride uses the same carrier as a player-commanded lift.
// Advance across scheduled departures and arrivals, including dropped frames.
const cageRide = (() => {
  const duration = 5.5;
  const dwell = 3;
  const leg = duration + dwell;
  let carrier;
  let phase = 0;

  function reset() {
    carrier = createTransport({
      path: u => [CAGE_X, mix(CAGE_LO, CAGE_HI, u), CAGE_Z],
      duration,
      capacity: 140
    });
    carrier.board('rider', 'lantern-passenger', 80, 'lower');
    phase = 0;
  }

  return function ride(time) {
    const next = time % (2 * leg);
    if (!carrier || next < phase) reset();
    for (const [start, target] of [[dwell, 'upper'], [leg + dwell, 'lower']]) {
      if (next >= start && (phase < start || phase === 0)) {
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
