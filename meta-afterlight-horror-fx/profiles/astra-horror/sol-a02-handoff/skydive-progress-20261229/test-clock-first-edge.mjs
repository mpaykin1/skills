import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {groundClock as base} from '../../SOL-A02-R16-Work-Kit/drowned-city-reference-round16/clock-world-support.mjs';
import {groundClock as candidate} from './clock-world-support.mjs';
let seed=4127;
const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const floorGeo=new T.PlaneGeometry(6,6,24,24);
const p=floorGeo.attributes.position;
for(let j=0;j<p.count;j++)p.setZ(j,0.12*Math.sin(p.getX(j)*2)*Math.cos(p.getY(j)*3));
const floor=new T.Mesh(floorGeo);
floor.name='fixture-floor';
floor.rotation.x=-Math.PI/2;
const sphere=new T.SphereGeometry(0.9,32,16);
const box=new T.BoxGeometry(1.8,0.8,1.3,8,4,8);
let failed=0,baseMs=0,candidateMs=0;
function run(fn,clock,seat){try{return {value:fn(T,clock,[floor],0.0015,seat),position:clock.position.toArray()}}catch(e){return {error:e.message}}}
for(let i=0;i<24;i++){
const clock=new T.Mesh(i%2?sphere:box);
clock.position.set(i===23?8:(rand()-0.5)*5,0.35,(rand()-0.5)*5);
clock.rotation.set(rand()*1.2,rand()*2,rand()*1.2);
const a=clock.clone(),b=clock.clone(),seat=!!(i%2);
let start=performance.now(),x=run(base,a,seat);baseMs+=performance.now()-start;
start=performance.now();let y=run(candidate,b,seat);candidateMs+=performance.now()-start;
if(JSON.stringify(x)!==JSON.stringify(y)){failed++;console.log('MISMATCH',i,x,y);}
if(i===0||i===23)console.log('SAMPLE',i,x);
}
console.log('fixtures=24 mismatches='+failed+' base_ms='+baseMs.toFixed(1)+' candidate_ms='+candidateMs.toFixed(1));
if(failed)process.exitCode=1;
