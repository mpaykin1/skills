'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const sibling=path.join(__dirname,'water-p2.js'),source=fs.readFileSync(fs.existsSync(sibling)?sibling:path.join(__dirname,'../runtime/water-p2.js'),'utf8');
const a=source.indexOf('function hyBallistic('),b=source.indexOf('function hySheet(',a);
assert(a>=0&&b>a,'missing actual runtime physics');
const fn=vm.runInNewContext(source.slice(a,b)+'\n({hyBallistic,hyAt})',{V:(x,y,z)=>({x,y,z})});
let n=0,err=0;
for(let flow=0;flow<=1.00001;flow+=.005){
 let axis=[0,-.22,.98],d=Math.hypot(...axis),o=[.56,1.42+axis[1]/d*.04,.40+axis[2]/d*.04],v=axis.map(x=>x/d*(1.35+flow*.72)),r=fn.hyBallistic(o,v,.375),p=fn.hyAt(o,v,r.tau);
 assert(r.tau>0&&Number.isFinite(r.tau));assert(Math.abs(p.y-.375)<1e-10);assert(Math.abs(p.z-1.28)<.64);assert(Math.abs(p.x-.56)<.55);err=Math.max(err,Math.abs(p.y-.375));n++;
}
let rejected=0;for(const q of [[[0,0,0],[0,1,0],.5],[[0,1,0],[0,NaN,0],.4]])try{fn.hyBallistic(...q)}catch{rejected++}assert(rejected===2);
console.log('PASS',n,'tower ballistic impacts inside basin; max analytic y error',err,'negative controls',rejected,'; math subset, not fluid simulation.');
