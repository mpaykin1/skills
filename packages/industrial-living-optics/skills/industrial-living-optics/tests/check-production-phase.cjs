'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const sibling=path.join(__dirname,'production.js'),source=fs.readFileSync(fs.existsSync(sibling)?sibling:path.join(__dirname,'../runtime/production.js'),'utf8');
const a=source.indexOf('function pr1Progress('),b=source.indexOf('function pr1Tick(',a);
assert(a>=0&&b>a,'missing exact production state function');
const fn=vm.runInNewContext(source.slice(a,b)+'\npr1Progress');
const L=6.20,eps=1e-6;
function phase(p,i=0){return fn((p-i*L/4)/.45,i)}
let pcount=0;
for(let i=0;i<4;i++)for(let p=0;p<L;p+=.01){let q=phase(p,i);assert(Number.isFinite(q.x)&&Number.isFinite(q.y)&&Number.isFinite(q.tilt));assert(Math.abs(q.p-p)<1e-8||Math.abs(q.p-p-L)<1e-8||Math.abs(q.p-p+L)<1e-8);if(q.stage==='belt'){assert(Math.abs(q.y-.168)<eps);assert(Math.abs(q.x-(-2.15+p-.72))<eps);}if(q.stage==='inside-receiver')assert(!q.visible);pcount++;}
for(let i=0;i<4;i++)for(let p of [.72,5.02,5.58,5.90]){let l=phase(p-1e-7,i),r=phase(p+1e-7,i);assert(Math.hypot(l.x-r.x,l.y-r.y)<.002,'visible path discontinuity '+p);}
let q1=fn(4,0),q2=fn(4.1,0);assert(q1.stage==='belt'&&q2.stage==='belt');assert(Math.abs(q2.x-q1.x-.045)<eps,'cargo must move exactly at belt distance');
let tray1=phase(5.24),tray2=phase(5.48);assert(tray1.stage==='discharge'&&tray2.stage==='discharge');assert(Math.abs((tray2.y-tray1.y)/(tray2.x-tray1.x)+Math.tan(.65))<eps,'chute slope');
assert.throws(()=>assert(Math.abs(q2.x-q1.x-.10)<eps),'bad ratio must reject');
assert.throws(()=>assert(Math.abs(tray2.y-tray1.y)<eps),'flat chute must reject');
console.log('PASS',pcount,'samples, 16 phase boundaries, exact distance, slope, two negative controls; mathematical subset, not standalone game runtime.');
