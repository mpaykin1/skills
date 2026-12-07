import assert from 'node:assert/strict';

// Chromium CDP touch injection exercises browser pointer capture. This is not
// a WebKit driver, physical-device measurement or whole-game QA verdict.
export async function probeChromiumJoystick(page) {
  const session = await page.context().newCDPSession(page);
  const stick = page.locator('#v7Stick'), box = await stick.boundingBox();
  assert.ok(box, 'Actual Observer joystick must be visible');
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const initial = await page.evaluate(() => window.__isle.player.pos.toArray());
  await stick.evaluate(element => {
    window.__qaDragEvents = [];
    for (const type of ['pointerdown', 'pointermove', 'pointerup']) element.addEventListener(type,
      event => window.__qaDragEvents.push({type, trusted: event.isTrusted, pointerType: event.pointerType}));
  });
  try {
    await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x,y,id:1}]});
    await session.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x:x+box.width*.28,y,id:1}]});
    await page.waitForFunction(initial => {
      const current = window.__isle.player.pos;
      return Math.hypot(current.x-initial[0], current.z-initial[2]) > .3;
    }, initial, {timeout: 30_000});
  } finally {
    try { await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); }
    finally { await session.detach(); }
  }
  const events = await page.evaluate(() => window.__qaDragEvents);
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) {
    assert.ok(events.some(event => event.type === type && event.trusted && event.pointerType === 'touch'),
      'Missing trusted joystick ' + type);
  }
  assert.match(await page.locator('#v7Knob').evaluate(element => element.style.transform), /^translate\(-50%,\s*-50%\)$/);
  assert.equal(await page.evaluate(() => window.__isle.G.state), 'play');
  return {driver: 'chromium-cdp-touch', horizontalMovement: true, releasedKnob: true};
}
