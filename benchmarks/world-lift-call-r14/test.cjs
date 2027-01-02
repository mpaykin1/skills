const assert=require('node:assert/strict'),path=require('node:path');if(process.argv.length!==5)throw Error('usage: node test.cjs transit.js old-adapter.js patched-adapter.js');const [T,S0,S1]=process.argv.slice(2).map(x=>require(path.resolve(x)));
const seed='synthetic-call-latch-verification',res=[];let e;for(let i=0;i<32&&!e;i++)e=T.neighbors(T.tile(0,i,0),seed).find(x=>x.type==='lift');assert(e);
for(const hz of [30,60,90,120,144,240]){
 const dt=1/hz;for(const action of [0,1]){
  const initialLiftY=action?0:e.rise, a=S0.createController(T,e,{from:action?e.b:e.a,initialLiftY}),b=S1.createController(T,e,{from:action?e.b:e.a,initialLiftY});
  a.tick({call:action},dt);b.tick({call:action},dt);
  for(let i=0;i<Math.ceil(hz*7);i++){a.tick({},dt);b.tick({},dt)}
  assert.equal(b.state.targetY,action?e.rise:0);assert.equal(b.state.platformY,action?e.rise:0);
  res.push({hz,action,original:a.state.platformY,fixed:b.state.platformY,expected:action?e.rise:0})
 }
}
// At a substep call pending must be wiped rather than leaking across restore or exit.
for(const mode of ['restore','resetExit']){let c=S1.createController(T,e,{from:e.b}),s=c.snapshot();c.tick({call:1},1/240);c[mode](s);for(let i=0;i<120;i++)c.tick({},1/60);assert.equal(c.state.platformY,0)}
// Latest command in the same fixed frame wins; invalid/missing input does not overwrite it.
let c=S1.createController(T,e,{from:e.b});c.tick({call:1},1/240);c.tick({call:0},1/240);c.tick({call:1},1/240);c.tick({call:2},1/240);assert.equal(c.state.targetY,e.rise);
// Accumulated null calls cannot change non-lift motion.
for(const a of ['x','y','z'])for(const sign of [-1,1]){
 let q=T.edge(T.tile(0,0,0),a,sign,seed);if(q.type==='lift')q=T.edge(T.tile(0,0,0),'x',sign,seed);let x=S0.createController(T,q,{from:q.from}),y=S1.createController(T,q,{from:q.from});
 for(let i=0;i<120;i++){let input={forward:sign*.6,lateral:.2,call:1};x.tick(input,1/144);y.tick(input,1/144);assert.deepEqual(x.snapshot(),y.snapshot());}
}
console.log(JSON.stringify({status:'PASS_ACTUAL_FIXED_STEP_CALL_LATCH',rows:res,originalLost:res.filter(r=>r.original!==r.expected).length,resetChecks:2,latestWins:true,nonLiftExact:720},null,2))
