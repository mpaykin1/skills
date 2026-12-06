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
