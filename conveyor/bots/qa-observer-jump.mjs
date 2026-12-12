import assert from 'node:assert/strict';

export async function probeObserverJump(page, plan) {
  assert.equal(plan.cases.length, 1);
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
