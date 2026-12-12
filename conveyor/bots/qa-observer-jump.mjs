import assert from 'node:assert/strict';

export async function probeObserverJump(page, plan) {
  assert.equal(plan.cases.length, 3);
  const scenario = plan.cases[0];
  assert.equal(scenario.scenarioId, 'jump-release-land');
  assert.deepEqual(scenario.actions.map(action => action.command), ['press-space', 'release-space', 'observe-landing']);
  assert.deepEqual(scenario.actions.map(action => action.parameters), [{minimumRise: .15}, {}, {heightTolerance: .05}]);
  assert.deepEqual(scenario.expected.map(outcome => outcome.id), ['airborne', 'released', 'landed']);
  await page.waitForFunction(() => window.__isle.G.state === 'play' && window.__isle.player.onGround, null, {timeout: 15_000});
  const height = await page.evaluate(() => window.__isle.player.pos.y);
  await page.evaluate(() => {
    window.__qaJumpObserver = new AbortController(); window.__qaJumpEvents = [];
    for (const type of ['keydown', 'keyup']) addEventListener(type, event => {
      if (event.code === 'Space') window.__qaJumpEvents.push({type, trusted: event.isTrusted,
        held: window.__isle.player.jumpHeld});
    }, {signal: window.__qaJumpObserver.signal});
  });
  try {
    await page.keyboard.down('Space');
    try {
      await page.waitForFunction(height => {
        const game = window.__isle, player = game.player;
        return game.G.state === 'play' && !player.onGround && player.vel.y > 0 && player.pos.y > height + .15;
      }, height, {timeout: 15_000});
    } finally { await page.keyboard.up('Space'); }
    await page.waitForFunction(height => {
      const game = window.__isle, player = game.player;
      return game.G.state === 'play' && player.onGround && !player.jumpHeld && Math.abs(player.pos.y - height) < .05;
    }, height, {timeout: 15_000});
    const events = await page.evaluate(() => window.__qaJumpEvents);
    assert.ok(events.some(event => event.type === 'keydown' && event.trusted && event.held === true));
    assert.ok(events.some(event => event.type === 'keyup' && event.trusted && event.held === false));
    return {driver: 'trusted-keyboard', airborne: true, released: true, landed: true};
  } finally {
    await page.evaluate(() => { window.__qaJumpObserver.abort(); delete window.__qaJumpObserver; delete window.__qaJumpEvents; });
  }
}

export async function probePausedJump(page, plan) {
  assert.equal(plan.cases.length, 3);
  const scenario = plan.cases[1];
  assert.equal(scenario.scenarioId, 'paused-space-denied');
  assert.deepEqual(scenario.actions.map(action => action.command), ['press-space-while-paused', 'release-space', 'observe-no-queued-jump']);
  assert.deepEqual(scenario.actions.map(action => action.parameters), [{clockInterval: .3, maxDrift: .01}, {}, {}]);
  assert.deepEqual(scenario.expected.map(outcome => outcome.id), ['blocked', 'not-queued']);
  const read = () => page.evaluate(() => ({state: window.__isle.G.state, time: window.__isle.G.time,
    position: window.__isle.player.pos.toArray(), held: window.__isle.player.jumpHeld, queued: window.__isle.player.jumpBuf}));
  const before = await read();
  assert.equal(before.state, 'paused'); assert.equal(before.held, false);
  await page.evaluate(() => {
    window.__qaPausedJumpObserver = new AbortController(); window.__qaPausedJumpTrusted = false;
    addEventListener('keydown', event => {
      if (event.code === 'Space' && event.isTrusted) window.__qaPausedJumpTrusted = true;
    }, {signal: window.__qaPausedJumpObserver.signal});
  });
  try {
    await page.keyboard.down('Space');
    let during;
    try {
      await page.waitForFunction(time => window.__isle.G.time > time + .3, before.time, {timeout: 15_000});
      during = await read();
    } finally { await page.keyboard.up('Space'); }
    const after = await read();
    assert.equal(await page.evaluate(() => window.__qaPausedJumpTrusted), true);
    for (const sample of [during, after]) {
      assert.equal(sample.state, 'paused'); assert.equal(sample.held, false);
      assert.equal(sample.queued, before.queued, 'Paused input must not create a future jump request');
      assert.ok(Math.hypot(...sample.position.map((value, i) => value - before.position[i])) < .01);
    }
    return {driver: 'trusted-keyboard', blocked: true, jumpNotQueued: true};
  } finally {
    await page.evaluate(() => { window.__qaPausedJumpObserver.abort(); delete window.__qaPausedJumpObserver; delete window.__qaPausedJumpTrusted; });
  }
}

export async function probeTouchJump(page, plan) {
  assert.equal(plan.cases.length, 3);
  const scenario = plan.cases[2];
  assert.equal(scenario.scenarioId, 'tap-action-jump-land');
  assert.deepEqual(scenario.actions.map(action => action.command), ['tap-v7-action', 'observe-touch-landing', 'observe-melee-cycle']);
  assert.deepEqual(scenario.actions.map(action => action.parameters), [{minimumRise: .15}, {}, {weapon: 'fists'}]);
  assert.deepEqual(scenario.expected.map(outcome => outcome.id), ['touch-activated', 'touch-airborne', 'touch-landed', 'melee-cycle']);
  await page.waitForFunction(() => window.__isle.G.state === 'play' && window.__isle.player.onGround, null, {timeout: 15_000});
  const height = await page.evaluate(() => window.__isle.player.pos.y);
  const button = page.locator('#v7Action'); assert.equal(await button.isVisible(), true);
  await button.evaluate(element => {
    if (window.__isle.combat.cur !== 'fists' || window.__isle.combat.atk) throw Error('Initial idle fists required');
    window.__qaTouchJumpObserver = new AbortController(); window.__qaTouchJumpEvents = [];
    const signal = window.__qaTouchJumpObserver.signal;
    const cycle = window.__qaTouchJumpCycle = {started: false, active: false, finished: false, weapon: null, phases: []};
    let frame;
    const readAttack = () => {
      const attack = window.__isle.combat.atk;
      if (attack) { cycle.started = true; cycle.weapon = attack.w.id; cycle.active ||= Boolean(attack.pose?.active); cycle.phases.push(attack.t); }
      else if (cycle.started) cycle.finished = true;
      if (!signal.aborted) frame = requestAnimationFrame(readAttack);
    };
    frame = requestAnimationFrame(readAttack);
    signal.addEventListener('abort', () => cancelAnimationFrame(frame), {once: true});
    for (const type of ['pointerdown', 'pointerup']) element.addEventListener(type, event => {
      window.__qaTouchJumpEvents.push({type, trusted: event.isTrusted, pointerType: event.pointerType,
        held: window.__isle.player.jumpHeld, attacking: window.__isle.input.src.touch});
    }, {signal: window.__qaTouchJumpObserver.signal});
  });
  try {
    await button.tap();
    const events = await page.evaluate(() => window.__qaTouchJumpEvents);
    assert.deepEqual(events, [
      {type: 'pointerdown', trusted: true, pointerType: 'touch', held: true, attacking: true},
      {type: 'pointerup', trusted: true, pointerType: 'touch', held: false, attacking: false}]);
    await page.waitForFunction(height => {
      const game = window.__isle, player = game.player;
      return game.G.state === 'play' && !player.onGround && player.pos.y > height + .15;
    }, height, {timeout: 15_000});
    await page.waitForFunction(() => {
      const game = window.__isle;
      return game.G.state === 'play' && game.player.onGround && !game.player.jumpHeld && !game.input.src.touch;
    }, null, {timeout: 15_000});
    await page.waitForFunction(() => window.__qaTouchJumpCycle.finished && !window.__isle.combat.atk, null, {timeout: 15_000});
    const cycle = await page.evaluate(() => window.__qaTouchJumpCycle);
    assert.equal(cycle.started, true); assert.equal(cycle.active, true); assert.equal(cycle.weapon, 'fists');
    assert.ok(Math.max(...cycle.phases) > Math.min(...cycle.phases), 'Source attack phase must progress');
    return {driver: 'trusted-touch-tap', airborne: true, released: true, landed: true,
      melee: {weapon: cycle.weapon, started: true, active: true, finished: true}};
  } finally {
    await page.evaluate(() => { window.__qaTouchJumpObserver.abort(); delete window.__qaTouchJumpObserver; delete window.__qaTouchJumpEvents; delete window.__qaTouchJumpCycle; });
  }
}
