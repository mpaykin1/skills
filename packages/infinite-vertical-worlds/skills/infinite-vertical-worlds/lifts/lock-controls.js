const lockControls = document.querySelector('#lock-controls');
const lockPanel = lockControls.querySelector('div');
const lockStatus = lockControls.querySelector('output');
const lockButtons = Object.fromEntries(Array.from(lockControls.querySelectorAll('button'),
  button => [button.dataset.lock, button]));
let manualLock = null;
let lockState = null;
let gateMotion = null;
const gateDuration = .85;

function showLockState() {
  lockButtons.open.hidden = !!manualLock || ST.seg.n !== 'lockClose' || !cagePanel.hidden;
  cageButtons.open.hidden = !!manualLock || !!manualCaisson || !cagePanel.hidden;
  if (!lockState) return;
  const { station, destination, gate } = lockState;
  const label = station ? (station === 'upper' ? 'Уровень канала' : 'Уровень реки')
    : destination === 'upper' ? 'Шлюз наполняется' : 'Шлюз опускает лодку';
  const gateLabel = gateMotion ? (gateMotion.to ? 'Затвор открывается' : 'Затвор закрывается')
    : gate ? 'Затвор открыт' : 'Затворы закрыты';
  const message = label + ' · ' + gateLabel;
  if (lockStatus.textContent !== message) lockStatus.textContent = message;
  lockButtons.gate.textContent = gate ? 'Закрыть затвор' : 'Открыть затвор';
  lockButtons.travel.textContent = station === 'lower' ? 'Наполнить шлюз' : 'Спустить воду';
  lockButtons.gate.disabled = !station || !!gateMotion;
  lockButtons.travel.disabled = !station || !!gate || !!gateMotion;
  lockButtons.close.disabled = lockButtons.travel.disabled;
}

function manualGateOpening(side) {
  if (!gateMotion || gateMotion.side !== side) return Number(lockState.gate === side);
  return transportPosition(u => mix(gateMotion.from, gateMotion.to, u), gateMotion.elapsed / gateDuration);
}

function tickManualLock(dt) {
  if (gateMotion) {
    gateMotion.elapsed += dt;
    if (gateMotion.elapsed >= gateDuration) gateMotion = null;
  }
  if (manualLock) lockState = manualLock.tick(dt);
  showLockState();
}

function closeLockPanel() {
  manualLock = lockState = gateMotion = null;
  lockPanel.hidden = true;
  showLockState();
}

lockControls.addEventListener('click', event => {
  const action = event.target.dataset.lock;
  if (action === 'open' && !manualLock && ST.seg.n === 'lockClose' && cagePanel.hidden) {
    const upstreamOpening = mech().gUp;
    if (upstreamOpening > 0) gateMotion = { side: 'upper', from: upstreamOpening, to: 0, elapsed: 0 };
    manualLock = createLockTransport({ lowerLevel: 0, upperLevel: CANAL_Y, duration: 5.5, capacity: 140, station: 'upper' });
    manualLock.openGate('upper');
    manualLock.board('rider', 'boat-passenger', 80, 'upper');
    manualLock.closeGate();
    lockState = manualLock.snapshot();
    lockPanel.hidden = false;
    showLockState();
    lockButtons.travel.focus();
    return;
  }
  if (!manualLock || !lockState.station || gateMotion) return;
  if (action === 'gate') {
    const side = lockState.station;
    if (lockState.gate) {
      manualLock.closeGate();
      gateMotion = { side, from: 1, to: 0, elapsed: 0 };
    } else if (manualLock.openGate(side)) {
      gateMotion = { side, from: 0, to: 1, elapsed: 0 };
    }
  } else if (action === 'travel') {
    manualLock.depart(lockState.station === 'upper' ? 'lower' : 'upper');
  } else if (action === 'close' && !lockState.gate) {
    // Both route positions use the same chamber coordinates as the manual trip.
    if (lockState.station === 'lower') ST.pos = ROUTE.start[10];
    ST.vel = 0;
    closeLockPanel();
    return;
  }
  lockState = manualLock.snapshot();
  showLockState();
});
