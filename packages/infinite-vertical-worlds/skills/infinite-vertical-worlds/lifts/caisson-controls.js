const caissonControls = document.querySelector('#caisson-controls');
const caissonPanel = caissonControls.querySelector('div');
const caissonStatus = caissonControls.querySelector('output');
const caissonButtons = Object.fromEntries(Array.from(caissonControls.querySelectorAll('button'),
  button => [button.dataset.caisson, button]));
let manualCaisson = null;
let caissonState = null;

function caissonLanding() {
  if (ST.seg.n === 'liftWait') return 'lower';
  if (ST.seg.n === 'liftTop') return 'upper';
  return null;
}

function showCaissonState() {
  caissonButtons.open.hidden = !!manualCaisson || !caissonLanding() || !cagePanel.hidden || !!manualLock;
  if (!caissonState) return;
  const { station, destination } = caissonState;
  const status = station ? (station === 'upper' ? 'Верхняя остановка' : 'Нижняя остановка')
    : destination === 'upper' ? 'Кессон поднимается' : 'Кессон опускается';
  if (caissonStatus.textContent !== status) caissonStatus.textContent = status;
  const direction = (station ?? destination) === 'upper' ? 'Опустить кессон' : 'Поднять кессон';
  if (caissonButtons.travel.textContent !== direction) caissonButtons.travel.textContent = direction;
  caissonButtons.travel.disabled = caissonButtons.close.disabled = !station;
}

function tickManualCaisson(dt) {
  if (manualCaisson) caissonState = manualCaisson.tick(dt);
  showCaissonState();
}

function closeCaissonPanel() {
  manualCaisson = caissonState = null;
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
  if (!manualCaisson || !caissonState.station) return;
  if (action === 'travel') {
    manualCaisson.depart(caissonState.station === 'upper' ? 'lower' : 'upper');
    caissonState = manualCaisson.snapshot();
    showCaissonState();
  } else if (action === 'close') {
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
