// OS-independent checks of installed official QAping Replay parser and scheduler. No physical input.
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.dirname(require.resolve('@qaping/rig/package.json'));
const pad=require(path.join(root,'lib/padscript.js')), scheduler=require(path.join(root,'lib/scheduler.js'));
(async()=>{
 const input={schema:pad.SCHEMA,source:'authored',moves:[{op:'hold',btn:'A',ms:100},{op:'neutral',ms:50},{op:'stick',stick:'L',x:0.8,y:0,ms:100},{op:'neutral',ms:100}]};
 assert(pad.validateScript(input).ok);
 assert(!pad.validateScript({...input,moves:[{op:'press',btn:'INVALID'}]}).ok);
 const events=Array.from(pad.changeEvents(input));assert(events.length>2);assert.deepEqual(events,Array.from(pad.changeEvents(input)));
 let t=0;const delivered=[];const playback=await scheduler.playEvents(events,{now:()=>t,doSleep:async ms=>{t+=Math.max(1,ms)},send:async e=>{delivered.push(e)}});assert.deepEqual(delivered,events);assert.equal(playback.sent,events.length);assert.deepEqual(events.at(-1).pad,pad.neutralPad());
 console.log(JSON.stringify({version:require('@qaping/rig/package.json').version,events:events.length,deterministic:true,schedulerDelivered:playback.sent,finalNeutral:true,invalidButtonRejected:true,lastEvent:events.at(-1),platform:process.platform,windowsPlayback:'not tested'}));
})().catch(e=>{console.error(e);process.exitCode=1});
