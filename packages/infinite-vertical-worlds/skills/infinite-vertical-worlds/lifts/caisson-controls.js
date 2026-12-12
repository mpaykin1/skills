const caissonControls = document.querySelector('#caisson-controls');
const caissonPanel = caissonControls.querySelector('div');
const caissonStatus = caissonControls.querySelector('output');
const caissonButtons = Object.fromEntries(Array.from(caissonControls.querySelectorAll('button'),
  button => [button.dataset.caisson, button]));
let manualCaisson = null;
let caissonState = null;
let caissonRiderStation = null;
let caissonRiderTransfer = null;
let caissonClimb = null;
const caissonClimbSpeed = 4;
const caissonBoardingTime = 1.8;

function caissonLanding() {
  if (ST.seg.n === 'liftWait') return 'lower';
  if (ST.seg.n === 'liftTop') return 'upper';
  return null;
}

function showCaissonState() {
  caissonButtons.open.hidden = !!manualCaisson || !caissonLanding() || !cagePanel.hidden || !!manualLock;
  if (!caissonState) return;
  const { station, destination, rider } = caissonState;
  const status = station ? (station === 'upper' ? 'Верхняя остановка' : 'Нижняя остановка')
    : destination === 'upper' ? 'Кессон поднимается' : 'Кессон опускается';
  const riderLabel = caissonClimb ? 'на лестнице' : caissonRiderTransfer ? 'переходит' : rider ? 'в лодке' : 'на настиле';
  const message = status + ' · Пассажир ' + riderLabel;
  if (caissonStatus.textContent !== message) caissonStatus.textContent = message;
  const direction = (station ?? destination) === 'upper' ? 'Опустить кессон' : 'Поднять кессон';
  if (caissonButtons.travel.textContent !== direction) caissonButtons.travel.textContent = direction;
  const boarding = rider ? 'На настил' : 'В лодку';
  if (caissonButtons.rider.textContent !== boarding) caissonButtons.rider.textContent = boarding;
  caissonButtons.travel.disabled = !station || !!caissonRiderTransfer;
  caissonButtons.close.disabled = caissonButtons.travel.disabled || !rider;
  caissonButtons.rider.disabled = caissonButtons.travel.disabled || !!caissonClimb || (!rider && caissonRiderStation !== station);
  caissonButtons.ladder.disabled = !caissonRiderStation || !!caissonRiderTransfer || !!caissonClimb;
}

function tickManualCaisson(dt) {
  if (manualCaisson) caissonState = manualCaisson.tick(dt);
  if (caissonRiderTransfer) {
    caissonRiderTransfer.elapsed += dt;
    if (caissonRiderTransfer.elapsed >= caissonBoardingTime) {
      const { station, boarding } = caissonRiderTransfer;
      if (boarding && manualCaisson.board('rider', 'boat-passenger', 80, station)) caissonRiderStation = null;
      caissonRiderTransfer = null;
      caissonState = manualCaisson.snapshot();
    }
  }
  if (caissonClimb) {
    caissonClimb.elapsed += dt;
    if (caissonClimb.elapsed >= caissonClimb.duration) {
      caissonRiderStation = caissonClimb.to;
      caissonClimb = null;
    }
  }
  showCaissonState();
}

function closeCaissonPanel() {
  manualCaisson = caissonState = caissonRiderStation = caissonRiderTransfer = caissonClimb = null;
  caissonPanel.hidden = true;
}

caissonControls.addEventListener('click', event => {
  const action = event.target.dataset.caisson;
  const station = caissonLanding();
  if (action === 'open' && !manualCaisson && station && cagePanel.hidden && !manualLock) {
    manualCaisson = createTransport({
      path: fraction => [0, mix(YB, CANAL_Y, fraction), LIFT_Z],
      duration: 8, capacity: 360, station
    });
    manualCaisson.board('rider', 'boat-passenger', 80, station);
    manualCaisson.board('cargo', 'boat', 180, station);
    caissonState = manualCaisson.snapshot();
    caissonPanel.hidden = false;
    showCaissonState();
    caissonButtons.travel.focus();
    return;
  }
  if (action === 'ladder' && caissonRiderStation && !caissonRiderTransfer && !caissonClimb) {
    const { lower, upper } = caissonEscapeRoute();
    caissonClimb = {
      to: caissonRiderStation === 'upper' ? 'lower' : 'upper',
      elapsed: 0,
      duration: 2 + (upper - lower) / caissonClimbSpeed
    };
    showCaissonState();
    return;
  }
  if (!manualCaisson || !caissonState.station || caissonRiderTransfer) return;
  if (action === 'travel') {
    manualCaisson.depart(caissonState.station === 'upper' ? 'lower' : 'upper');
    caissonState = manualCaisson.snapshot();
    showCaissonState();
  } else if (action === 'rider') {
    const landing = caissonState.station;
    if (caissonClimb) return;
    const boarding = !caissonState.rider;
    if (boarding && caissonRiderStation !== landing) return;
    if (!boarding) {
      if (manualCaisson.unload(landing, 'rider') === null) return;
      caissonRiderStation = landing;
    }
    caissonRiderTransfer = { station: landing, elapsed: 0, boarding };
    caissonState = manualCaisson.snapshot();
    showCaissonState();
  } else if (action === 'close' && caissonState.rider) {
    ST.pos = ROUTE.start[caissonState.station === 'upper' ? 4 : 2] + .01;
    ST.vel = 0;
    closeCaissonPanel();
  }
});

// Fixed escape route beside the starboard rail, clear of the boat and counterweights.
function caissonEscapeRoute() {
  const deck = { x: 2.55, z: LIFT_Z + .35, width: 1.9, depth: 2.7, thickness: .18 };
  const ladder = { x: 3.32, z: LIFT_Z + .9, halfWidth: .35, maxRungGap: .28 };
  return { deck, ladder, lower: YB + .56, upper: CANAL_Y + .56 };
}

function buildCaissonEscapeRoute() {
  const { deck, ladder, lower, upper } = caissonEscapeRoute();
  for (const y of [lower, upper]) {
    box(deck.x, y - deck.thickness, deck.z, deck.width, deck.thickness, deck.depth, 'wood');
    for (const z of [deck.z - .95, deck.z + .95]) {
      limb([deck.x - .58, y - .16, z], [4.15, y - 1.12, z], .07, .07, 'wood');
    }
    for (const z of [deck.z - .83, deck.z + .83]) {
      limb([deck.x + .84, y, z], [deck.x + .84, y + 1, z], .065, .065, 'gold');
    }
  }
  for (const z of [ladder.z - ladder.halfWidth, ladder.z + ladder.halfWidth]) {
    limb([ladder.x, lower - .1, z], [ladder.x, upper + .75, z], .06, .06, 'wood');
  }
  const intervals = Math.ceil((upper - lower) / ladder.maxRungGap);
  for (let rung = 0; rung <= intervals; rung++) {
    const y = mix(lower, upper, rung / intervals);
    limb([ladder.x, y, ladder.z - ladder.halfWidth], [ladder.x, y, ladder.z + ladder.halfWidth], .032, .032, 'gold');
  }
}

function caissonRiderPosition() {
  if (!caissonRiderStation) return null;
  const { deck, ladder, lower, upper } = caissonEscapeRoute();
  const landing = caissonRiderStation === 'upper' ? upper : lower;
  if (caissonClimb) {
    const { elapsed, duration, to } = caissonClimb;
    const approach = Math.max(0, Math.min(1, elapsed, duration - elapsed));
    const climb = Math.max(0, Math.min(1, (elapsed - 1) / (duration - 2)));
    return [mix(deck.x - .5, ladder.x - .16, approach),
      mix(landing, to === 'upper' ? upper : lower, climb),
      mix(deck.z + .3, ladder.z, approach)];
  }
  const movement = caissonRiderTransfer;
  const fraction = movement ? transportPosition(u => u, movement.elapsed / caissonBoardingTime) : 1;
  const across = movement?.boarding ? 1 - fraction : fraction;
  const x = mix(0, deck.x - .5, across);
  const y = mix(landing - .29, landing, across) + .43 * Math.sin(Math.PI * across);
  return [x, y, deck.z + .3];
}

function caissonRiderParts() {
  const rider = caissonRiderPosition();
  return rider ? [[cageRiderMesh, rider, 0, 1]] : [];
}
