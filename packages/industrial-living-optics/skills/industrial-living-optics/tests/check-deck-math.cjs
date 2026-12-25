const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({window:{__mapDonorOnly:true},console,Math});
vm.runInContext(fs.readFileSync(process.argv[2]||'steel-p10.js','utf8')+'\n'+fs.readFileSync(process.argv[3]||'deck-p12.js','utf8'),ctx);
const d=ctx.window.__industrialDeck,steel=ctx.window.__industrialSteel;
let checks=0,maxPeriodic=0,maxUV=0,distinct=new Set(),ribs=0,rust=0,polish=0;
for(let i=0;i<47;i++)for(let j=0;j<39;j++){
 let u=(i+.219)/47,v=(j+.618)/39,q=d.sample(u,v);
 for(let a of [d.sample(u+1,v),d.sample(u,v-1),d.sample(u-2,v+3)])for(let k of Object.keys(q)){let x=[q[k]].flat(),y=[a[k]].flat();for(let n=0;n<x.length;n++){let e=Math.abs(x[n]-y[n]);maxPeriodic=Math.max(maxPeriodic,e);assert(e<1e-7);checks++;}}
 for(let a of [...q.c,q.height])assert(Number.isFinite(a)&&a>=0&&a<=255);
 for(let a of [q.rib,q.rough,q.metal,q.wear,q.polished,q.rust])assert(Number.isFinite(a)&&a>=0&&a<=1);
 if(q.rib>.35)ribs++;if(q.rust>.6)rust++;if(q.polished>.35)polish++;
 distinct.add(q.c.map(Math.round).join(','));
}
assert(ribs>50&&rust>50&&polish>20&&distinct.size>100);
for(let scale of [[.25,.07,1.95],[19.2,.12,1.95],[2.66,.22,2.55]])for(let n of [[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]]){let axes=n.map((x,i)=>x===0?i:-1).filter(x=>x>=0);for(let s of [-.5,-.3,.0,.1,.5])for(let t of [-.5,-.2,0,.3,.5]){let p=[0,0,0],q=[0,0,0];p[axes[0]]=s;p[axes[1]]=t;q[axes[0]]=.3;q[axes[1]]=-.4;let a=steel.uv(p,n,scale,d.period,[.375,.617]),b=steel.uv(q,n,scale,d.period,[.375,.617]),real=Math.hypot(...p.map((v,i)=>(v-q[i])*scale[i])),e=Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])*d.period-real);maxUV=Math.max(maxUV,e);assert(e<1e-9);checks++;}}
for(let a of [[NaN,0],[0,Infinity],[0,0,NaN]])assert.throws(()=>d.sample(...a));let offs=Array.from({length:100},(_,i)=>d.offset(i*.27,1.3,0,'deck').join(','));assert.equal(new Set(offs).size,100);
console.log(JSON.stringify({checks,maxPeriodic,maxUV,ribs,rust,polish,distinct:distinct.size,offsets:offs.length,negative:3}));
