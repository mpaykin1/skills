import fs from 'node:fs';import {MODELS,wingAngle,neutralFlightFrames} from './motion.mjs';
const rows=fs.readFileSync('native_motion.tsv','utf8').trim().split('\n').map(l=>l.split(' ').map(Number));let max=0,hover=0,clockError=0,anglePairs=0,flightRuntimeMax=0;
for(let i=0;i<rows.length;i++){
 const [t,beat,...a]=rows[i],hoverMode=i>4147;
 for(let j=0;j<4;j++){const e=Math.abs(a[j]-wingAngle(MODELS[j+1],t,hoverMode?-1:t,beat));if(hoverMode)hover=Math.max(hover,e);else max=Math.max(max,e);anglePairs++;}
}
const flight=neutralFlightFrames();for(let i=0;i<flight.length;i++){clockError=Math.max(clockError,Math.abs(flight[i].beat-rows[i][1]));for(let j=0;j<4;j++)flightRuntimeMax=Math.max(flightRuntimeMax,Math.abs(flight[i].angles[j+1]-rows[i][j+2]));}
if(max>.0001||hover>.0001||clockError>.03||flightRuntimeMax>.001)throw Error('source mismatch '+[max,hover,clockError]);
const out={sourceMethod:'Exact excerpt of pinned MIT Silkmoth/Fly C++ compiled g++ with isolated FMath replacements',groups:rows.length,flight:4148,hover:481,anglePairs,maxAngleDeltaRad:max,maxHoverAngleDeltaRad:hover,neutralBeatClockDeltaRad:clockError,neutralRuntimeMaxAngleDeltaRad:flightRuntimeMax,fullUnrealWorld:false};fs.writeFileSync('motion-proof.json',JSON.stringify(out,null,2));console.log(out)
