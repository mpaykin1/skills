const waterDrive = {flow: true};
function updateWaterDrive(state) {
  cageButtons.flow.disabled = cageButtons.reserve.disabled = false;
  cageButtons.flow.textContent = 'Вода: ' + (waterDrive.flow ? 'вкл' : 'выкл');
  cageButtons.reserve.textContent = 'Резерв: ' + (state.reserve ? 'вкл' : 'выкл');
}
cageControls.addEventListener('click', event => {
  const action = event.target.dataset.cage;
  if (!manualCage || !['flow', 'reserve'].includes(action)) return;
  event.stopImmediatePropagation();
  if (action === 'flow') {
    waterDrive.flow = !waterDrive.flow;
    manualCage.setFlow(waterDrive.flow ? .14 : 0);
  } else {
    manualCage.useReserve(!manualCage.snapshot().reserve);
  }
  showCageState(manualCage.snapshot());
}, true);
