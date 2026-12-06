const lockControls = document.querySelector('#lock-controls');
const lockPanel = lockControls.querySelector('div');
const lockStatus = lockControls.querySelector('output');
const lockButtons = Object.fromEntries(Array.from(lockControls.querySelectorAll('button'),
  button => [button.dataset.lock, button]));
let manualLock = null;
let lockState = null;

function showLockState() {
  lockButtons.open.hidden = !!manualLock || ST.seg.n !== 'lockClose' || !cagePanel.hidden;
  cageButtons.open.hidden = !!manualLock || !cagePanel.hidden;
  if (!lockState) return;
  const { station, destination, gate } = lockState;
  const label = station ? (station === 'upper' ? 'Уровень канала' : 'Уровень реки')
    : destination === 'upper' ? 'Шлюз наполняется' : 'Шлюз опускает лодку';
  const message = label + (gate ? ' · Затвор открыт' : ' · Затворы закрыты');
  if (lockStatus.textContent !== message) lockStatus.textContent = message;
  lockButtons.gate.textContent = gate ? 'Закрыть затвор' : 'Открыть затвор';
  lockButtons.travel.textContent = station === 'lower' ? 'Наполнить шлюз' : 'Спустить воду';
  lockButtons.gate.disabled = !station;
  lockButtons.travel.disabled = !station || !!gate;
  lockButtons.close.disabled = !station || !!gate;
}

function tickManualLock(dt) {
  if (manualLock) lockState = manualLock.tick(dt);
  showLockState();
}

function closeLockPanel() {
  manualLock = lockState = null;
  lockPanel.hidden = true;
  showLockState();
}

lockControls.addEventListener('click', event => {
  const action = event.target.dataset.lock;
  if (action === 'open' && !manualLock && ST.seg.n === 'lockClose' && cagePanel.hidden) {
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
  if (!manualLock || !lockState.station) return;
  if (action === 'gate') {
    if (lockState.gate) manualLock.closeGate();
    else manualLock.openGate(lockState.station);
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
