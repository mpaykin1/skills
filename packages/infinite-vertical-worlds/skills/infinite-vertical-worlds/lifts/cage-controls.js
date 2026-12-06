const cageControls = document.querySelector('#cage-controls');
const cagePanel = cageControls.querySelector('div');
const cageStatus = cageControls.querySelector('output');
const cageButtons = Object.fromEntries(Array.from(cageControls.querySelectorAll('button'),
  button => [button.dataset.cage, button]));
const landings = { lower: 'Внизу', upper: 'Наверху' };
let manualCage;
let manualTime;
let displayedState;

function showCageState(state) {
  const { station, destination, rider, cargo, riderStation, cargoStation } = state;
  const displayKey = [station, destination, riderStation, cargoStation].join('/');
  if (displayKey === displayedState) return;
  displayedState = displayKey;
  const status = station ? landings[station] : destination === 'upper' ? 'Лифт поднимается' : 'Лифт опускается';
  const message = status + ' · Пассажир: ' + (rider ? 'в лифте' : landings[riderStation].toLowerCase()) + ' · Груз: ' + (cargo ? 'в лифте' : landings[cargoStation].toLowerCase());
  if (cageStatus.textContent !== message) cageStatus.textContent = message;
  cageButtons.rider.textContent = rider ? 'Выйти' : 'Войти';
  cageButtons.cargo.textContent = cargo ? 'Выгрузить' : 'Загрузить';
  cageButtons.travel.textContent = station === 'upper' ? 'Вниз' : 'Вверх';
  cageButtons.rider.disabled = !station || (!rider && riderStation !== station);
  cageButtons.cargo.disabled = !station || (!cargo && cargoStation !== station);
  cageButtons.travel.disabled = !station;
  cageButtons.close.disabled = !station;
}

function startManualCage(time) {
  manualCage = createStationTransport({
    path: u => [CAGE_X, mix(CAGE_LO, CAGE_HI, u), CAGE_Z], duration: 5.5, capacity: 230
  }, {
    rider: { id: 'passenger', mass: 80, station: 'lower' },
    cargo: { id: 'crate', mass: 55, station: 'lower' }
  });
  manualTime = time;
}

function pilotedCagePosition(time) {
  if (!manualCage) {
    const automatic = cageRide(time);
    if (cagePanel.hidden || automatic.station !== 'lower') return automatic.position[1];
    startManualCage(time);
  }
  const state = manualCage.tick(Math.max(0, time - manualTime));
  manualTime = time;
  showCageState(state);
  return state.position[1];
}

cageControls.addEventListener('click', event => {
  const action = event.target.dataset.cage;
  if (action === 'open') {
    if (manualCage) {
      showCageState(manualCage.snapshot());
    } else {
      cageStatus.textContent = 'Лифт вернётся на нижнюю площадку';
      cageButtons.rider.textContent = 'Войти';
      cageButtons.cargo.textContent = 'Загрузить';
      cageButtons.travel.textContent = 'Вверх';
      cageButtons.rider.disabled = cageButtons.cargo.disabled = cageButtons.travel.disabled = true;
    }
    cagePanel.hidden = false;
    cageButtons.open.hidden = true;
    cageButtons.close.focus();
  } else if (action === 'close') {
    cagePanel.hidden = true;
    cageButtons.open.hidden = false;
    cageButtons.open.focus();
  } else if (action && manualCage) {
    const state = manualCage.snapshot();
    if (action === 'travel') {
      manualCage.depart(state.station === 'upper' ? 'lower' : 'upper');
    } else if (state[action]) {
      manualCage.unload(action);
    } else {
      manualCage.board(action);
    }
    showCageState(manualCage.snapshot());
  }
});

function buildCageCargo() {
  box(0, 0, 0, .44, .39, .48, 'wood');
  for (const x of [-.15, .15]) box(x, .385, 0, .055, .035, .51, 'gold');
  for (const z of [-.25, .25]) {
    limb([-.19, .05, z], [.19, .34, z], .028, .028, 'gold');
  }
}

const cageFloorHeight = .15;
const cageFloorEdge = .95;
const landingDepth = 2;

function buildLandingLadder(lowerDeck, upperDeck) {
  const z = CAGE_Z + cageFloorEdge + landingDepth + .08;
  const halfWidth = .34;
  const intervals = Math.ceil((upperDeck - lowerDeck) / .28);
  for (const x of [CAGE_X - halfWidth, CAGE_X + halfWidth]) {
    limb([x, lowerDeck, z], [x, upperDeck + .8, z], .045, .045, 'wood');
  }
  for (let i = 0; i <= intervals; i++) {
    const y = mix(lowerDeck, upperDeck, i / intervals);
    limb([CAGE_X - halfWidth, y, z], [CAGE_X + halfWidth, y, z], .027, .027, 'gold');
  }
}

function buildCageLandings() {
  buildLandingLadder(CAGE_LO + cageFloorHeight, CAGE_HI + cageFloorHeight);
  for (const y of [CAGE_LO, CAGE_HI]) {
    box(CAGE_X, y + cageFloorHeight - .24, CAGE_Z + cageFloorEdge + landingDepth / 2, 2.1, .24, landingDepth, 'wood');
    for (const x of [-.9, .9]) {
      limb([CAGE_X + x, y - 1.3, CAGE_Z + 2.8],
        [CAGE_X + x, y - .18, CAGE_Z + 1.15], .075, .075, 'gold');
    }
  }
}

function cageOccupantParts(cageY) {
  const state = manualCage?.snapshot();
  const landingY = station => station === 'upper' ? CAGE_HI : CAGE_LO;
  const rider = state?.riderStation ?
    [CAGE_X - .45, landingY(state.riderStation) + cageFloorHeight, CAGE_Z + 1.65] :
    [CAGE_X - .35, cageY + cageFloorHeight, CAGE_Z];
  const cargoStation = !state ? 'lower' : state.cargoStation;
  const cargo = cargoStation ?
    [CAGE_X + .45, landingY(cargoStation) + cageFloorHeight, CAGE_Z + 1.65] :
    [CAGE_X + .4, cageY + cageFloorHeight, CAGE_Z];
  return [[cageRiderMesh, rider, 0, 1], [cageCargoMesh, cargo, 0, 1]];
}
