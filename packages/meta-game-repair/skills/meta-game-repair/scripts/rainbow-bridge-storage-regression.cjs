const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(process.argv[2]||'trial/platform-rainbow.js','utf8');
async function run(failed){
 let reads=0,writes=0,result;
 const window={bridge:{initialize:async()=>{},platform:{language:'en',sendMessage:async()=>{},on(){}},storage:{get:async()=>{reads++;if(failed)throw Error('read failed');return ['{"best":199,"muted":true}'];},set:async()=>{writes++;}},EVENT_NAME:{},advertisement:{on(){},showInterstitial(){}}},beginRainbow:api=>{result=api;api.ready();api.write({best:88,muted:false});}};
 await vm.runInNewContext(code,{window,setTimeout:(fn,ms)=>setTimeout(fn,ms).unref()});
 assert.equal(reads,1);
 assert.equal(writes,failed?0:1);
 assert.equal(result.save.best,failed?undefined:199);
}
(async()=>{await run(false);await run(true);console.log('Bridge adapter contract: blocked progress writes after failed initial read');})().catch(e=>{console.error(e);process.exitCode=1});
