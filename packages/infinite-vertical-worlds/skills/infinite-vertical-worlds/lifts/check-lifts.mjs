// Bot check for the IVW lift kit: node check-lifts.mjs [path/to/cascades-lifts.html]
// Chromium + WebKit, iPhone 390x844, common globals pre-occupied, no network.
// Walks the whole route and proves the machines agree with the boat: caisson carries it up,
// lock water lowers with it, gates are closed while levels differ, the people lift moves.
import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {chromium, webkit} from 'playwright-core';

const args = process.argv.slice(2);
const water = args.includes('--water');
const html = resolve(args.find(arg => !arg.startsWith('--')) || resolve(dirname(fileURLToPath(import.meta.url)), 'cascades-lifts.html'));
const inline = args.includes('--inline');
const entry = inline ? 'https://ivw.test/cascades-lifts.html' : pathToFileURL(html).href;
const body = inline ? await readFile(html, 'utf8') : null;

async function checkMechanismTravel(page) {
  const travel = await page.evaluate(() => {
    const { ST, ROUTE, mech } = window.__ivwLift;
    const saved = { pos: ST.pos, seg: ST.seg, time: ST.time };
    const segments = Object.fromEntries(ROUTE.start.map((pos, i) => [ROUTE.at(pos + 1e-7).n, i]));
    const range = name => {
      const i = segments[name];
      return [ROUTE.start[i], ROUTE.start[i + 1] ?? ROUTE.total];
    };
    const sample = (from, to, f) => Array.from({ length: 65 }, (_, i) => f(from + (to - from) * i / 64));
    const boat = pos => {
      ST.pos = pos;
      ST.seg = ROUTE.at(pos);
      return { position: ST.seg.p, ...mech() };
    };
    try {
      const caisson = range('liftUp');
      const lock = range('lockLower');
      // The final point of lockLower shares a boundary with lockOpen.
      lock[1] -= 1e-7;
      const channel = [range('bridge')[0], range('canal')[1]];
      const cage = t => {
        ST.time = t;
        return mech().cageY;
      };
      return {
        caisson: [sample(...caisson, boat), sample(...caisson.toReversed(), boat)],
        caissonReturn: sample(range('bridge')[0] + 5, range('bridge')[0] + 60, boat),
        lock: [sample(...lock, boat), sample(...lock.toReversed(), boat)],
        lockRefill: sample(range('descent')[0] + 5, range('descent')[0] + 27, boat),
        channel: [sample(...channel, boat), sample(...channel.toReversed(), boat)],
        cage: [sample(3, 8.5, cage), sample(11.5, 17, cage)]
      };
    } finally {
      Object.assign(ST, saved);
    }
  });

  function expectTravel(name, values, direction) {
    assert.ok(direction * (values.at(-1) - values[0]) > 0.1, name + ' travels between terminals');
    for (let i = 1; i < values.length; i++) {
      assert.ok(direction * (values[i] - values[i - 1]) >= -1e-6, name + ' stays monotonic');
    }
  }

  for (const [i, samples] of travel.caisson.entries()) {
    const y = samples.map(({ position }) => position[1]);
    expectTravel('caisson', y, i === 0 ? 1 : -1);
    const balance = samples[0].cy + samples[0].cw;
    for (const [j, { cy, cw }] of samples.entries()) {
      assert.ok(Math.abs(cy - y[j]) < 1e-6, 'caisson stays with the ship');
      assert.ok(Math.abs(cy + cw - balance) < 1e-6, 'counterweight stays opposed to caisson');
    }
  }
  const empty = travel.caissonReturn;
  expectTravel('empty caisson return', empty.map(({ cy }) => cy), -1);
  assert.ok(Math.abs(empty[0].cy - travel.caisson[0].at(-1).cy) < 1e-6, 'empty caisson starts at upper landing');
  assert.ok(Math.abs(empty.at(-1).cy - travel.caisson[0][0].cy) < 1e-6, 'empty caisson returns to lower landing');
  const emptyBalance = empty[0].cy + empty[0].cw;
  assert.ok(empty.every(({ cy, cw }) => Math.abs(cy + cw - emptyBalance) < 1e-6), 'counterweight stays opposed on the return');
  assert.ok(empty.at(-1).position[1] > empty.at(-1).cy, 'ship remains in the upper canal');

  for (const [i, samples] of travel.lock.entries()) {
    const y = samples.map(({ position }) => position[1]);
    expectTravel('lock', y, i === 0 ? -1 : 1);
    for (const [j, { lockY, gUp, gDown }] of samples.entries()) {
      assert.ok(Math.abs(lockY - y[j]) < 1e-6, 'lock water stays with the ship');
      assert.equal(gUp + gDown, 0, 'both gates remain closed while the water level changes');
    }
  }
  const refill = travel.lockRefill;
  const lowWater = travel.lock[0].at(-1).lockY;
  const highWater = travel.lock[0][0].lockY;
  expectTravel('lock refill', refill.map(({ lockY }) => lockY), 1);
  assert.ok(Math.abs(refill[0].lockY - lowWater) < 1e-6, 'refill starts at river level');
  assert.ok(Math.abs(refill.at(-1).lockY - highWater) < 1e-6, 'refill reaches canal level');
  assert.equal(refill[0].gDown, 0, 'downstream gate closes before refill starts');
  assert.ok(refill.at(-1).gUp > 0, 'upstream gate opens once the chamber is full');
  for (const { lockY, gUp, gDown } of refill) {
    if (lockY > lowWater + 1e-6 && lockY < highWater - 1e-6) {
      assert.equal(gUp + gDown, 0, 'both gates remain closed during refill');
    }
  }

  for (const [i, samples] of travel.channel.entries()) {
    expectTravel('aqueduct', samples.map(({ position }) => position[2]), i === 0 ? 1 : -1);
    const y = samples[0].position[1];
    assert.ok(samples.every(({ position }) => Math.abs(position[1] - y) < 1e-6), 'aqueduct stays level');
  }
  expectTravel('passenger cage ascent', travel.cage[0], 1);
  expectTravel('passenger cage descent', travel.cage[1], -1);
  assert.equal(travel.cage[0][0], travel.cage[1].at(-1), 'cage returns to the same landing');
}

async function checkPilotedCage(page) {
  const open = page.getByRole('button', { name: 'Управлять лифтом' });
  if (!await open.count()) return;
  await open.tap();
  const mooredAt = await page.evaluate(() => window.__ivwLift.ST.pos);
  await page.getByRole('button', { name: 'Войти', exact: true }).tap({ timeout: 60000 });
  await page.getByRole('button', { name: 'Загрузить', exact: true }).tap();
  await page.getByRole('button', { name: 'Вверх', exact: true }).tap();
  assert.equal(await page.getByRole('button', { name: 'Выгрузить' }).isDisabled(), true);
  assert.equal(await page.getByRole('button', { name: 'К кораблю' }).isDisabled(), true);
  await page.waitForFunction(() => document.querySelector('#cage-controls output').textContent.startsWith('Наверху'),
    null, { timeout: 40000 });
  await page.getByRole('button', { name: 'Выгрузить' }).tap();
  assert.match(await page.locator('#cage-controls output').textContent(), /Пассажир: в лифте · Груз: наверху/);
  assert.equal(await page.evaluate(() => window.__ivwLift.ST.pos), mooredAt);
  await page.getByRole('button', { name: 'К кораблю' }).tap();
  await open.tap();
  assert.equal(await page.locator('#cage-controls output').textContent(), 'Наверху · Пассажир: в лифте · Груз: наверху');
  assert.equal(await page.getByRole('button', { name: 'Загрузить', exact: true }).isEnabled(), true);
  await page.getByRole('button', { name: 'Загрузить', exact: true }).tap();
  await page.getByRole('button', { name: 'Вниз', exact: true }).tap();
  await page.waitForFunction(() => document.querySelector('#cage-controls output').textContent.startsWith('Внизу'),
    null, { timeout: 40000 });
  await page.getByRole('button', { name: 'Выйти', exact: true }).tap();
  await page.getByRole('button', { name: 'Выгрузить' }).tap();
  assert.match(await page.locator('#cage-controls output').textContent(), /Пассажир: внизу · Груз: внизу/);
  await page.getByRole('button', { name: 'К кораблю' }).tap();
  assert.equal(await open.isVisible(), true);
  await page.waitForFunction(pos => window.__ivwLift.ST.pos !== pos, mooredAt);

  await open.tap();
  const ladder = page.getByRole('button', { name: 'По лестнице' });
  const status = page.locator('#cage-controls output');
  for (const deck of ['наверху', 'внизу']) {
    await ladder.tap();
    assert.equal(await ladder.isDisabled(), true);
    await page.waitForFunction(target => {
      const value = document.querySelector('#cage-controls output').textContent;
      return value.includes('Пассажир: ' + target + ' · Груз: внизу');
    }, deck, { timeout: 90000 });
    assert.match(await status.textContent(), /^Внизу · /);
  }
  await page.getByRole('button', { name: 'К кораблю' }).tap();
}

async function checkPilotedLock(page) {
  const controls = page.locator('#lock-controls');
  if (!await controls.count()) return;
  const open = controls.getByRole('button', { name: 'Управлять шлюзом' });
  const exit = controls.getByRole('button', { name: 'К маршруту' });
  const gate = controls.locator('[data-lock="gate"]');
  const travel = controls.locator('[data-lock="travel"]');
  const status = controls.locator('output');
  await page.keyboard.press('Space');
  await page.evaluate(() => {
    const { ST, ROUTE } = window.__ivwLift;
    ST.pos = ROUTE.start[8] + .3;
    ST.vel = 0;
  });
  await open.tap();
  await exit.tap();
  await open.tap();
  await gate.tap();
  await page.waitForFunction(() => {
    const { gUp, gDown, lockY } = window.__ivwLift.mech();
    return gUp > 0 && gUp < 1 && gDown === 0 && lockY === 3;
  });
  assert.equal(await travel.isDisabled(), true, 'opening and open gates block descent');
  await gate.tap();
  await page.waitForFunction(() => {
    const { gUp, lockY } = window.__ivwLift.mech();
    return gUp > 0 && gUp < 1 && lockY === 3;
  });
  assert.equal(await exit.isDisabled(), true, 'exit waits for the gate to close fully');
  async function checkWaterTravel(destination, level) {
    await travel.tap();
    assert.equal(await gate.isDisabled(), true, 'water in motion blocks the gate');
    assert.equal(await exit.isDisabled(), true, 'boat stays in the chamber while the water moves');
    await page.waitForFunction(() => {
      const { ST, mech } = window.__ivwLift;
      const { lockY, gUp, gDown } = mech();
      return lockY > 0 && lockY < 3 && Math.abs(ST.boat[1] - lockY) < 1e-6 && !gUp && !gDown;
    });
    await page.waitForFunction(label => document.querySelector('#lock-controls output').textContent.startsWith(label),
      destination, { timeout: 40000 });
    await page.waitForFunction(y => {
      const { ST, mech } = window.__ivwLift;
      return mech().lockY === y && ST.boat[1] === y;
    }, level);
  }

  await checkWaterTravel('Уровень реки', 0);
  await gate.tap();
  await page.waitForFunction(() => window.__ivwLift.mech().gDown === 1);
  assert.match(await status.textContent(), /Затвор открыт/);
  await gate.tap();
  await checkWaterTravel('Уровень канала', 3);
  await gate.tap();
  await page.waitForFunction(() => {
    const { gUp, gDown } = window.__ivwLift.mech();
    return gUp === 1 && gDown === 0;
  });
  await gate.tap();
  await checkWaterTravel('Уровень реки', 0);
  await exit.tap();
  await page.waitForFunction(() => window.__ivwLift.ST.seg.n === 'lockOpen');
  await page.keyboard.press('Space');
}

async function checkCaissonPassage(page) {
  const clearances = await page.evaluate(() => {
    const { ST, ROUTE, mech, boatMesh, caissonM, routeStep, routePose } = window.__ivwLift;
    if (!routePose) return null;
    const saved = { ...ST };
    const hull = boatMesh.flatMap(triangle => triangle.v);
    const caisson = caissonM.flatMap(triangle => triangle.v);
    const near = (a, b) => Math.abs(a - b) < 1e-6;
    const sideTop = Math.max(...caisson.filter(([x, , z]) =>
      (near(x, -1.225) || near(x, -1.475)) && near(Math.abs(z), 3.15)).map(([, y]) => y));
    const endTop = Math.max(...caisson.filter(([, , z]) =>
      near(Math.abs(z), 2.925) || near(Math.abs(z), 3.175)).map(([, y]) => y));
    const [centerX, , centerZ] = ROUTE.at(ROUTE.start[2] + .1).p;
    const minClearance = { entrance: Infinity, exit: Infinity };
    try {
      for (const [name, segment, finish] of [['entrance', 1, 'liftWait'], ['exit', 4, 'canal']]) {
        const at = ROUTE.at(ROUTE.start[segment] + .001);
        const behind = ROUTE.at(ROUTE.start[segment] - .1);
        for (let phase = 0; phase < 8; phase++) {
          ST.pos = at.pos;
          ST.vel = 0;
          ST.time = phase * .5;
          ST.yaw = segment === 1 ? Math.atan2(at.p[2] - behind.p[2], at.p[0] - behind.p[0]) : -Math.PI / 2;
          ST.pitch = ST.roll = 0;
          for (let frame = 0; frame < 2200; frame++) {
            const dt = 1 / 60;
            ST.time += dt;
            routeStep(dt);
            routePose(dt);
            const [bx, by, bz] = ST.boat;
            if (Math.abs(bx - centerX) < 4.2 && Math.abs(bz - centerZ) < 6) {
              const { cy } = mech();
              const sy = Math.sin(ST.yaw), cyaw = Math.cos(ST.yaw);
              const sp = Math.sin(ST.pitch), cp = Math.cos(ST.pitch);
              const sr = Math.sin(ST.roll), cr = Math.cos(ST.roll);
              for (const [x, y, z] of hull) {
                const ry = y * cr - z * sr, rz = y * sr + z * cr;
                const rx = x * cp - ry * sp;
                const wx = bx - centerX + rx * cyaw - rz * sy;
                const wz = bz - centerZ + rx * sy + rz * cyaw;
                const wy = by - cy + x * sp + ry * cp;
                if (wx >= -1.475 && wx <= -1.225 && Math.abs(wz) <= 3.15) {
                  minClearance[name] = Math.min(minClearance[name], wy - sideTop);
                }
                if (Math.abs(wz) >= 2.925 && Math.abs(wz) <= 3.175 && Math.abs(wx) <= 1.475) {
                  minClearance[name] = Math.min(minClearance[name], wy - endTop);
                }
              }
            }
            if (ST.seg.n === finish) break;
          }
        }
      }
      return minClearance;
    } finally {
      Object.assign(ST, saved);
    }
  });
  if (!clearances) return;
  for (const [name, gap] of Object.entries(clearances)) {
    assert.ok(Number.isFinite(gap) && gap > .1, name + ' clearance over caisson railing: ' + gap);
  }
}

async function checkCaissonEscapeRoute(page) {
  const route = await page.evaluate(() => {
    const { caissonEscapeRoute, caissonEscapeMesh } = window.__ivwLift;
    if (!caissonEscapeRoute) return null;
    const spec = caissonEscapeRoute();
    const points = caissonEscapeMesh.flatMap(triangle => triangle.v);
    const landings = [spec.lower, spec.upper].map(y =>
      points.some(([x, py, z]) => Math.abs(py - y) < 1e-6
        && Math.abs(x - (spec.deck.x - spec.deck.width / 2)) < 1e-6
        && Math.abs(z - (spec.deck.z - spec.deck.depth / 2)) < 1e-6));
    const rungs = points.filter(([x, , z]) => Math.abs(x - (spec.ladder.x - .032)) < 1e-6
      && Math.abs(z - (spec.ladder.z - spec.ladder.halfWidth)) < 1e-6).map(([, y]) => y);
    const rungCenters = [...new Set(rungs)].sort((a, b) => a - b);
    return {
      landings,
      minX: Math.min(...points.map(([x]) => x)),
      first: rungCenters[0],
      last: rungCenters.at(-1),
      maxGap: Math.max(...rungCenters.slice(1).map((y, i) => y - rungCenters[i])),
      lower: spec.lower,
      upper: spec.upper,
      allowedGap: spec.ladder.maxRungGap
    };
  });
  if (!route) return;
  assert.deepEqual(route.landings, [true, true], 'both escape decks are rendered');
  assert.ok(route.minX > 1.475 + .1, 'escape structure clears the side of the caisson');
  assert.ok(Math.abs(route.first - route.lower) < 1e-6);
  assert.ok(Math.abs(route.last - route.upper) < 1e-6);
  assert.ok(route.maxGap <= route.allowedGap + 1e-6, 'reachable rung spacing throughout the tower');
}

async function checkPilotedCaisson(page) {
  const controls = page.locator('#caisson-controls');
  if (!await controls.count()) return;
  const open = controls.getByRole('button', { name: 'Управлять кессоном' });
  const travel = controls.locator('[data-caisson="travel"]');
  const exit = controls.getByRole('button', { name: 'К маршруту' });
  const status = controls.locator('output');
  const rider = controls.locator('[data-caisson="rider"]');
  const ladder = controls.getByRole('button', { name: 'По лестнице' });
  await page.keyboard.press('Space');
  const { low, high, balance } = await page.evaluate(() => {
    const { ST, ROUTE, mech } = window.__ivwLift;
    ST.pos = ROUTE.start[2] + .3;
    ST.seg = ROUTE.at(ST.pos);
    ST.vel = 0;
    ST.yaw = 0;
    const { cy, cw } = mech();
    return { low: ST.seg.p[1], high: ROUTE.at(ROUTE.start[4] + .01).p[1], balance: cy + cw };
  });
  for (const [landing, level, segment, direction] of [
    ['Верхняя остановка', high, 'liftTop', 'Кессон поднимается'],
    ['Нижняя остановка', low, 'liftWait', 'Кессон опускается']
  ]) {
    await open.tap();
    await rider.tap();
    await page.waitForFunction(() => {
      const point = window.__ivwLift.caissonRiderPosition();
      return point && point[0] > .1 && point[0] < 1.9;
    });
    assert.equal(await exit.isDisabled(), true);
    await page.waitForFunction(() => document.querySelector('#caisson-controls output').textContent.endsWith('на настиле'));
    assert.equal(await exit.isDisabled(), true, 'route stays paused while passenger is on the deck');
    await travel.tap();
    assert.equal(await exit.isDisabled(), true);
    assert.ok((await status.textContent()).startsWith(direction));
    await ladder.tap();
    assert.equal(await ladder.isDisabled(), true);
    assert.equal(await rider.isDisabled(), true);
    await page.waitForFunction(({ low, high }) => {
      const { caissonRiderPosition, caissonEscapeRoute, mech } = window.__ivwLift;
      const [x, y, z] = caissonRiderPosition();
      const { ladder: rail } = caissonEscapeRoute();
      return x === rail.x - .16 && z === rail.z && y > low + 2 && y < high - 2
        && Math.abs(y - mech().cy) > .1;
    }, { low, high });
    await page.waitForFunction(({ low, high, balance }) => {
      const { ST, mech } = window.__ivwLift;
      const { cy, cw } = mech();
      return cy > low + .1 && cy < high - .1 && cy === ST.boat[1] && Math.abs(cy + cw - balance) < 1e-6;
    }, { low, high, balance });
    await page.waitForFunction(({ landing, level }) => {
      const { ST, mech } = window.__ivwLift;
      return document.querySelector('#caisson-controls output').textContent.startsWith(landing)
        && mech().cy === level && ST.boat[1] === level;
    }, { landing, level }, { timeout: 60000 });
    const clearance = await page.evaluate(() => {
      const { ST, boatMesh, sailMesh } = window.__ivwLift;
      const points = [...boatMesh, ...sailMesh].flatMap(triangle => triangle.v);
      const c = Math.cos(ST.yaw), s = Math.sin(ST.yaw);
      // Limits are the inner faces of the caisson side and end walls, floor and crossbeam.
      return {
        side: 1.225 - Math.max(...points.map(([x, , z]) => Math.abs(x * c - z * s))),
        end: 2.925 - Math.max(...points.map(([x, , z]) => Math.abs(x * s + z * c))),
        floor: .9 + Math.min(...points.map(([, y]) => y)),
        overhead: 3.9 - Math.max(...points.map(([, y]) => y)),
        pitch: ST.pitch,
        roll: ST.roll
      };
    });
    assert.equal(clearance.pitch, 0);
    assert.equal(clearance.roll, 0);
    for (const key of ['side', 'end', 'floor', 'overhead']) {
      assert.ok(clearance[key] > .1, key + ' clearance: ' + clearance[key]);
    }
    await page.waitForFunction(level => {
      const { caissonRiderPosition, caissonEscapeRoute } = window.__ivwLift;
      const { deck } = caissonEscapeRoute();
      const [x, y] = caissonRiderPosition();
      return x === deck.x - .5 && Math.abs(y - (level + .56)) < 1e-6;
    }, level, { timeout: 120000 });
    assert.equal(await exit.isDisabled(), true, 'route stays paused until passenger boards');
    await rider.tap();
    await page.waitForFunction(() => window.__ivwLift.caissonRiderPosition() === null);
    await exit.tap();
    await page.waitForFunction(name => window.__ivwLift.ST.seg.n === name, segment);
  }
  await page.keyboard.press('Space');
}

async function checkWaterLift(page, engine) {
  const output = resolve(process.env.IVW_SCREENSHOTS || 'ivw-water-screenshots');
  await mkdir(output, {recursive: true});
  const controls = page.locator('#cage-controls');
  const status = controls.locator('output');
  const control = action => controls.locator(`[data-cage="${action}"]`);
  const waitForStatus = state => page.waitForFunction(state =>
    document.querySelector('#cage-controls output')?.textContent.startsWith(state),
    state, {timeout: 90000});

  await control('open').tap();
  await control('rider').tap();
  await control('cargo').tap();
  for (const [moving, arrival, name] of [
    ['Лифт поднимается', 'Наверху', 'ascent'],
    ['Лифт опускается', 'Внизу', 'descent'],
  ]) {
    await control('travel').tap();
    await waitForStatus(moving);
    await control(name === 'ascent' ? 'flow' : 'reserve').tap();
    await waitForStatus('Лифт остановлен');
    const held = await page.evaluate(() => window.__ivwLift.mech().cageY);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.__ivwLift.mech().cageY), held, 'Stopped drive must hold the loaded cage');
    await control('reserve').tap();
    await waitForStatus(moving);
    assert.match(await status.textContent(), /Пассажир: в лифте · Груз: в лифте/);
    await page.screenshot({path: resolve(output, `${engine}-water-${name}.png`)});
    await waitForStatus(arrival);
    assert.match(await status.textContent(), /Пассажир: в лифте · Груз: в лифте/);
  }
  await control('rider').tap();
  await control('cargo').tap();
  assert.equal(await status.textContent(), 'Внизу · Пассажир: внизу · Груз: внизу');
}


async function checkBrakeCooling(page, engine) {
  const probeUrl = 'https://ivw.test/brake-cooling.html';
  const source = body ?? await readFile(html, 'utf8');
  const marker = 'function pilotedCagePosition(time) {';
  assert.ok(source.includes(marker), 'The water lift fixture must expose a simulation step');
  // Advance the simulation in this page only. The normal route above
  // still runs the original HTML at the regular frame rate.
  const fixture = source.replace(marker, `
window.brakeTestLandingHeight = () => CAGE_HI;
window.advanceBrakeTest = seconds => {
  const frameTime = manualTime;
  pilotedCagePosition(frameTime + seconds);
  manualTime = frameTime;
};
${marker}`);
  await page.route(probeUrl, route => route.fulfill({contentType: 'text/html; charset=utf-8', body: fixture}));
  await page.goto(probeUrl);

  const controls = page.locator('#cage-controls');
  const status = controls.locator('output');
  const control = action => controls.locator(`[data-cage="${action}"]`);
  const advance = seconds => page.evaluate(seconds => window.advanceBrakeTest(seconds), seconds);
  await control('open').tap();
  await control('rider').tap();
  await control('cargo').tap();

  for (let trip = 0; trip < 10; trip++) {
    await control('travel').tap();
    await advance(12.1);
    if (await control('travel').isDisabled()) break;
    assert.match(await status.textContent(), /^Наверху/);
    await control('travel').tap();
    await advance(12.1);
    assert.match(await status.textContent(), /^Внизу/);
  }
  assert.match(await status.textContent(), /^Тормоз остывает/);
  assert.equal(await control('travel').isDisabled(), true);
  assert.match(await control('travel').textContent(), /Вниз/);
  // The test clock updates the controls synchronously, before WebGL draws.
  const frame = await page.locator('canvas').getAttribute('data-frames');
  await page.waitForFunction(previous => {
    const canvas = document.querySelector('canvas');
    return Number(canvas.dataset.frames) > previous
      && Math.abs(window.__ivwLift.mech().cageY - window.brakeTestLandingHeight()) < 1e-6;
  }, Number(frame));
  assert.match(await status.textContent(), /^Тормоз остывает/);
  const output = resolve(process.env.IVW_SCREENSHOTS || 'ivw-water-screenshots');
  await page.screenshot({path: resolve(output, `${engine}-water-brake-cooling.png`)});

  await control('rider').tap();
  await control('ladder').tap();
  await advance(60);
  assert.match(await status.textContent(), /^Наверху · Пассажир: внизу · Груз: в лифте/);
  assert.equal(await control('travel').isEnabled(), true);
  await control('travel').tap();
  await advance(12.1);
  assert.match(await status.textContent(), /^Внизу/);
  console.log(engine + ': brake warning, escape ladder and departure after cooling OK');
}

async function run(type, opts = {}) {
  const browser = await type.launch(opts);
  const problems = [];
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    page.setDefaultTimeout(45000);
    await page.route('**/*', route => {
      const url = route.request().url();
      if (inline && url === entry) return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
      if (!inline && url.startsWith('file:')) return route.continue();
      problems.push('net ' + url);
      return route.abort();
    });
    page.on('pageerror', (e) => problems.push(e.message));
    await page.addInitScript(() => { window.t = window.P = window.g = window.W = window.H = 1; });
    await page.goto(entry);
    await page.waitForFunction(() => {
      const canvas = document.querySelector('canvas');
      return window.__ivwLift && (Number(canvas.dataset.frames || 0) >= 4
        || canvas.dataset.renderer === 'canvas-compatibility')
        || document.querySelector('#err')?.style.display === 'grid';
    }, null, {timeout: 45000});
    const renderer = await page.locator('canvas').getAttribute('data-renderer');
    assert.ok(renderer, await page.locator('#err').textContent());
    if (water) {
      assert.match(await page.title(), /Water Lift/, 'Expected the --water build');
      await checkWaterLift(page, type.name());
      await checkBrakeCooling(page, type.name());
      assert.deepEqual(problems, []);
      console.log(type.name() + ' (' + renderer + '): loaded water lift round trip OK');
      return;
    }
    await checkMechanismTravel(page);
    const total = await page.evaluate(() => window.__ivwLift.ROUTE.total);
    const starts = await page.evaluate(() => window.__ivwLift.ROUTE.start);
    const seen = new Set();
    // A short segment can end before the frame sample when the boat is moving.
    await page.keyboard.press('Space');
    for (const [k, s] of starts.entries()) {
      const next = starts[k + 1] ?? total;
      for (const f of [0.35, 0.8]) {
        const pos = s + (next - s) * f;
        const sample = await page.evaluate(p => {
          const { ST, ROUTE } = window.__ivwLift;
          const canvas = document.querySelector('canvas');
          ST.pos = p;
          ST.vel = 0;
          const segment = ROUTE.at(p);
          return {
            pos: segment.pos,
            name: segment.n,
            frame: canvas.dataset.renderer === 'canvas-compatibility' ? null : Number(canvas.dataset.frames)
          };
        }, pos);
        await page.waitForFunction(({ pos, frame }) => {
          const canvas = document.querySelector('canvas');
          return window.__ivwLift.ST.seg.pos === pos
            && (frame === null || Number(canvas.dataset.frames) > frame);
        }, sample);
        const r = await page.evaluate(() => { const L = window.__ivwLift, m = L.mech(); return {k: L.ST.seg.k, n: L.ST.seg.n, y: L.ST.seg.p[1], ...m}; });
        assert.equal(r.n, sample.name, 'rendered segment matches the sampled route position');
        seen.add(r.n);
        if (r.n === 'liftUp') assert.ok(Math.abs(r.cy - r.y) < 1e-6, 'caisson must carry the boat');
        if (r.n === 'lockLower') { assert.ok(Math.abs(r.lockY - r.y) < 1e-6, 'lock water must carry the boat'); assert.equal(r.gUp, 0); assert.equal(r.gDown, 0); }
        if (r.n === 'canal' || r.n === 'lockIn') assert.equal(r.gDown, 0, 'lower gate closed while the chamber is full');
      }
    }
    assert.equal(seen.size, starts.length, 'every route segment visited: ' + [...seen].join(','));
    await page.keyboard.press('Space');
    const f1 = await page.evaluate(() => Number(document.querySelector('canvas').dataset.frames || 0));
    await page.waitForTimeout(600);
    const f2 = await page.evaluate(() => Number(document.querySelector('canvas').dataset.frames || 0));
    assert.ok(f2 > f1 || (await page.evaluate(() => document.querySelector('canvas').dataset.renderer)) === 'canvas-compatibility', 'frames advance');
    for (const [selector, label, check] of [
      ['#cage-controls', 'manual passenger lift', checkPilotedCage],
      ['#lock-controls', 'manual lock', checkPilotedLock],
      ['#caisson-controls', 'manual caisson passage', checkCaissonPassage],
      ['#caisson-controls', 'caisson escape route', checkCaissonEscapeRoute],
      ['#caisson-controls', 'manual caisson and ladder', checkPilotedCaisson]
    ]) {
      if (!await page.locator(selector).count()) continue;
      console.log(type.name() + ': ' + label);
      await check(page);
    }
    assert.deepEqual(problems, []);
    console.log(type.name() + ' (' + renderer + '): OK — ' + seen.size + ' route segments, total ' + total.toFixed(1));
  } finally { await browser.close(); }
}
await run(chromium, {executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
await run(webkit);
