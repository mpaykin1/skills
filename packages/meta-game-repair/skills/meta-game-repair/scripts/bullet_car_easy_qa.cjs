const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const assert=require('assert/strict'),fs=require('fs');
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});let results=[];try{
const p=await b.newPage({offline:true,viewport:{width:960,height:540}}),errors=[];p.on('console',m=>{if(m.type()==='error')console.error(m.text())});p.on('pageerror',e=>(errors.push(e.stack),console.error(e.stack)));
await p.addInitScript(()=>{localStorage.setItem('bulletcar2.difficulty','0');localStorage.setItem('nsn_circle','20');localStorage.setItem('bulletcar2.finish.v1',JSON.stringify({quality:'low',volume:0,music:0}));});
await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv[2])).href);await p.waitForFunction(()=>window.__easyMode&&window.__game,{timeout:90000});await p.click('#play');
// Exercise all public ordinary spawn paths, including null admission callers.
const admitted=await p.evaluate(()=>{let n=0;for(let i=0;i<12;i++)if(__game.spawn(['crawler','runner','hound','giant'][i%4]))n++;return{n,state:__easyMode.state};});assert.equal(admitted.n,2);assert.equal(admitted.state.active,2);assert.equal(await p.evaluate(()=>__v21.clingerTest()),false);console.log("stage",results.length);results.push({cap:admitted});
// Natural reset, then force a real roof attacker through existing debug fixture.
await p.click('#bc2-pause');await p.click('#restartBtn');await p.evaluate(()=>__v13.setMode('gunner'));
await p.evaluate(()=>__v21.attachTest('crawler'));await p.waitForFunction(()=>__easyMode.state.attached>0);
await p.keyboard.press('KeyX');await p.waitForFunction(()=>__easyMode.state.assists>0&&__easyMode.state.attached===0);console.log("stage",results.length);results.push({manual:await p.evaluate(()=>__easyMode.state)});
// Clinger auto-assistance must work without autoAim (which itself removes it).
await p.click('#bc2-pause');await p.click('#restartBtn');assert.equal(await p.evaluate(()=>__v21.clingerTest()),true);
await p.waitForFunction(()=>__easyMode.state.assists>0&&!__easyMode.state.clinger,{timeout:30000});console.log("stage",results.length);results.push({clinger:await p.evaluate(()=>__easyMode.state)});
await p.evaluate(()=>__v13.setMode('gunner'));const shots=await p.evaluate(()=>__arsenal.state.shots);await p.keyboard.down('Space');
let minAmmo=1e6,maxActive=0;const samples=[];for(let i=0;i<60;i++){await p.waitForTimeout(100);const s=await p.evaluate(()=>__easyMode.state);samples.push(s);minAmmo=Math.min(minAmmo,s.ammo);maxActive=Math.max(maxActive,s.active);assert(s.reload===0&&!s.broken);}
await p.keyboard.up('Space');assert(minAmmo>0);assert(maxActive<=2);assert(await p.evaluate(()=>__arsenal.state.shots)>shots+10);console.log("stage",results.length);results.push({sustained:{minAmmo,maxActive,shots:await p.evaluate(()=>__arsenal.state.shots)}});
await p.evaluate(()=>__v13.skipTo('under'));await p.waitForFunction(()=>__v13.state.phase==='under');await p.waitForTimeout(15000);assert((await p.evaluate(()=>__easyMode.state.active))<=2);console.log("stage",results.length);results.push({under:await p.evaluate(()=>__easyMode.state)});
assert.deepEqual(errors,[]);fs.writeFileSync('easy-difficulty-trace.json',JSON.stringify({samples}));fs.writeFileSync('easy-qa-results.json',JSON.stringify({results,errors},null,2));console.log(JSON.stringify({status:'PASS',results,errors}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
