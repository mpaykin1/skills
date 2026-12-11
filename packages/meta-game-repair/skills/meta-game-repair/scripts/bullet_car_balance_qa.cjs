const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('assert/strict'),fs=require('fs');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});try{
const p=await b.newPage({offline:true,viewport:{width:640,height:360}}),errors=[],tiers=[];p.on('pageerror',e=>{if(!errors.length){errors.push(e.stack);console.error(e.stack)}});
await p.addInitScript(()=>{localStorage.setItem('bulletcar2.finish.v1',JSON.stringify({quality:'low',volume:0,music:0}));localStorage.setItem('nsn_circle','20')});
await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv[2])).href);await p.waitForFunction(()=>window.__balance&&window.__game,{timeout:60000});
for(let level=0;level<5;level++){
 await p.locator('#diffR').evaluate((e,l)=>{e.value=String(l);e.dispatchEvent(new Event('input',{bubbles:true}))},level);await p.click('#play');
 const tier=await p.evaluate(()=>{let admitted=0;for(let i=0;i<14;i++)if(__game.spawn('crawler'))admitted++;return{admitted,state:__balance.state,types:__finish.state.difficulty.types}});
 assert.equal(tier.admitted,[2,2,4,6,8][level]);assert.equal(tier.state.active,tier.admitted);tiers.push(tier);
 await p.click('#bc2-pause');await p.click('#bc2-main-menu');
}
for(let i=1;i<5;i++){assert(tiers[i].state.profile.hp>tiers[i-1].state.profile.hp);assert(tiers[i].state.profile.dmg>tiers[i-1].state.profile.dmg);assert(tiers[i].state.profile.cap>=tiers[i-1].state.profile.cap);}
await p.locator('#diffR').evaluate(e=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#mode-fixed');await p.click('#fixedGunner');await p.click('#play');
const firstContacts=await p.evaluate(()=>__motiondiag.state.totalContacts),samples=[],types=new Set();
// Normal director; no injected enemies, aiming, health, route edits or forced kills.
for(let i=0;i<90;i++){
 await p.waitForTimeout(1000);const s=await p.evaluate(()=>({...__balance.state,hp:__game.state.hp,kills:__game.state.kills,contacts:__motiondiag.state.totalContacts,over:__finish.state.pause.over}));assert.deepEqual(errors,[]);samples.push(s);for(const m of s.creatures)types.add(m.type);
 assert(s.active<=2&&s.ammo>0&&!s.over);if(i%15===0)console.log(JSON.stringify({second:i,types:[...types],contacts:s.contacts-firstContacts,kills:s.kills,state:s.creatures}));
}
assert(types.size>=4,'Must encounter multiple distinct types');assert(samples.at(-1).contacts>firstContacts,'Enemies must actually attack');assert(samples.at(-1).kills>0,'Assistance must release occupied slots');assert.deepEqual(errors,[]);
fs.writeFileSync('balance-qa-results.json',JSON.stringify({tiers,samples,types:[...types],errors},null,2));await p.screenshot({path:'balance-game.png'});console.log(JSON.stringify({status:'PASS',types:[...types],contacts:samples.at(-1).contacts-firstContacts,kills:samples.at(-1).kills,tiers:tiers.map(t=>t.state.profile),errors}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
