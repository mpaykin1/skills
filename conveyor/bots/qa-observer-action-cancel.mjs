import assert from 'node:assert/strict';

export async function probeChromiumActionCancel(page, plan) {
  assert.equal(plan.cases.length, 1);
  const scenario=plan.cases[0];
  assert.equal(scenario.scenarioId,'cancel-action-and-tap-again');
  assert.deepEqual(scenario.actions.map(action=>action.command),['hold-v7-action','cancel-v7-action','tap-v7-action-again']);
  assert.deepEqual(scenario.actions.map(action=>action.parameters),[{}, {clockInterval:.3}, {}]);
  assert.deepEqual(scenario.expected.map(outcome=>outcome.id),['held','cancelled','recovered']);
  await page.waitForFunction(()=>window.__isle.G.state==='play' && window.__isle.player.onGround && !window.__isle.combat.atk);
  const button=page.locator('#v7Action'), box=await button.boundingBox();
  assert.ok(box);
  const before=await page.evaluate(()=>window.__OBSERVER_WORLD_V7__.mobile.counters.pressCount);
  await button.evaluate(element=>{
    window.__qaActionCancelEvents=[];window.__qaActionCancelAbort=new AbortController();
    for(const type of ['pointerdown','pointerup','pointercancel'])element.addEventListener(type,event=>{
      window.__qaActionCancelEvents.push({type,trusted:event.isTrusted,pointerType:event.pointerType,
        held:window.__isle.player.jumpHeld,attack:window.__isle.input.src.touch,pressed:element.classList.contains('is-pressed')});
    },{signal:window.__qaActionCancelAbort.signal});
  });
  const session=await page.context().newCDPSession(page);
  let ended=false;
  try {
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]});
    await page.waitForFunction(()=>window.__qaActionCancelEvents.some(e=>e.type==='pointerdown'&&e.trusted&&e.held&&e.attack&&e.pressed));
    await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    await page.waitForFunction(()=>window.__qaActionCancelEvents.some(e=>e.type==='pointercancel'&&e.trusted&&!e.held&&!e.attack&&!e.pressed));
    ended=true;
    const clock=await page.evaluate(()=>window.__isle.G.time);
    await page.waitForFunction(clock=>window.__isle.G.time>clock+.3,clock);
    assert.deepEqual(await page.evaluate(()=>({held:window.__isle.player.jumpHeld,attack:window.__isle.input.src.touch,
      pressed:document.querySelector('#v7Action').classList.contains('is-pressed')})),{held:false,attack:false,pressed:false});
    await page.waitForFunction(()=>window.__isle.G.state==='play'&&window.__isle.player.onGround&&!window.__isle.combat.atk);
    await button.tap();
    await page.waitForFunction(()=>window.__isle.player.onGround&&!window.__isle.player.jumpHeld&&!window.__isle.input.src.touch&&!window.__isle.combat.atk);
    const events=await page.evaluate(()=>window.__qaActionCancelEvents);
    assert.deepEqual(events.map(e=>e.type),['pointerdown','pointercancel','pointerdown','pointerup']);
    assert.ok(events.every(e=>e.trusted&&e.pointerType==='touch'));
    assert.deepEqual(events.map(e=>[e.held,e.attack,e.pressed]),[[true,true,true],[false,false,false],[true,true,true],[false,false,false]]);
    assert.equal(await page.evaluate(()=>window.__OBSERVER_WORLD_V7__.mobile.counters.pressCount),before+2);
    return {driver:'chromium-cdp-touch',cancelled:true,flagsReleased:true,nextTapAccepted:true};
  } finally {
    try {if(!ended)await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});}
    finally {
      await session.detach();
      await page.evaluate(()=>{window.__qaActionCancelAbort.abort();delete window.__qaActionCancelAbort;delete window.__qaActionCancelEvents;});
    }
  }
}
