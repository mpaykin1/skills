import assert from 'node:assert/strict';

// Scoped Chromium contract replay; not a WebKit or physical-device verdict.
export async function probeChromiumJoystick(page, plan) {
  assert.equal(plan.cases.length, 2);
  const results = [];
  for (const [index, scenario] of plan.cases.entries()) {
    const cancel = index === 1;
    assert.equal(scenario.scenarioId, cancel ? 'drag-and-cancel' : 'drag-and-release');
    assert.deepEqual(scenario.actions.map(action => action.command),
      ['drag-v7-stick', cancel ? 'cancel-v7-stick' : 'release-v7-stick', 'observe-player-stop']);
    assert.deepEqual(scenario.actions[0].parameters, {offsetFraction: .28, minimumDistance: .3});
    assert.deepEqual(scenario.actions[1].parameters, {});
    assert.deepEqual(scenario.actions[2].parameters, {maxSpeed: .02, maxDrift: .02, clockInterval: .3});
    assert.deepEqual(scenario.expected.map(outcome => outcome.id), ['moved', cancel ? 'cancelled' : 'released', 'stopped']);
    results.push(await runJoystickGesture(page, cancel ? 'touchCancel' : 'touchEnd'));
  }
  return results;
}

async function runJoystickGesture(page, endType) {
  const session = await page.context().newCDPSession(page);
  const stick = page.locator('#v7Stick'), box = await stick.boundingBox();
  assert.ok(box, 'Actual Observer joystick must be visible');
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const initial = await page.evaluate(() => window.__isle.player.pos.toArray());
  await stick.evaluate(element => {
    window.__qaDragObserver?.abort();
    window.__qaDragObserver = new AbortController();
    window.__qaDragEvents = [];
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) element.addEventListener(type,
      event => window.__qaDragEvents.push({type, trusted: event.isTrusted, pointerType: event.pointerType}), {signal: window.__qaDragObserver.signal});
  });
  try {
    await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x,y,id:1}]});
    await session.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x:x+box.width*.28,y,id:1}]});
    await page.waitForFunction(initial => {
      const current = window.__isle.player.pos;
      return Math.hypot(current.x-initial[0], current.z-initial[2]) > .3;
    }, initial, {timeout: 30_000});
  } finally {
    try {
      await session.send('Input.dispatchTouchEvent', {type: endType, touchPoints: []});
      // The protocol acknowledgement can precede DOM dispatch. Keep the input
      // session alive until the actual trusted terminal event reaches the stick.
      await page.waitForFunction(type => window.__qaDragEvents.some(event =>
        event.type === type && event.trusted && event.pointerType === 'touch'),
      endType === 'touchCancel' ? 'pointercancel' : 'pointerup', {timeout: 10_000});
    }
    finally { await session.detach(); }
  }
  const events = await page.evaluate(() => { window.__qaDragObserver.abort(); return window.__qaDragEvents; });
  for (const type of ['pointerdown', 'pointermove', endType === 'touchCancel' ? 'pointercancel' : 'pointerup']) {
    assert.ok(events.some(event => event.type === type && event.trusted && event.pointerType === 'touch'),
      'Missing trusted joystick ' + type);
  }
  assert.match(await page.locator('#v7Knob').evaluate(element => element.style.transform), /^translate\(-50%,\s*-50%\)$/);
  assert.equal(await page.evaluate(() => window.__isle.G.state), 'play');
  await page.waitForFunction(() => {
    const game = window.__isle, velocity = game.player.vel;
    return game.G.state === 'play' && Math.hypot(velocity.x, velocity.z) < .02;
  }, null, {timeout: 30_000});
  const stopped = await page.evaluate(() => ({time: window.__isle.G.time, position: window.__isle.player.pos.toArray()}));
  await page.waitForFunction(time => window.__isle.G.time > time + .3, stopped.time, {timeout: 30_000});
  const after = await page.evaluate(() => ({state: window.__isle.G.state, position: window.__isle.player.pos.toArray()}));
  assert.equal(after.state, 'play');
  assert.ok(Math.hypot(stopped.position[0]-after.position[0], stopped.position[2]-after.position[2]) < .02,
    'Released joystick must leave the live player stopped across continuing frames');
  return {driver: 'chromium-cdp-touch', endType, horizontalMovement: true, releasedKnob: true, playerStopped: true};
}
