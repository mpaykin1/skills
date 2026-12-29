// CPU equivalence and stability testing. No native frame or claim of art quality.
const fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const roots=process.argv.slice(2,6);assert.equal(roots.length,4);
const inventory=JSON.parse(fs.readFileSync(process.argv[6],'utf8'));const manifest=JSON.parse(fs.readFileSync(process.argv[7],'utf8'));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
for(let i=0;i<4;i++)assert.equal(sha(fs.readFileSync(roots[i])),inventory['a'+(i+1)].worker_sha256);
const d=roots.map((p,i)=>{
 const s=fs.readFileSync(p,'utf8'),old=i!==1;
 const prefix=old?s.slice(s.indexOf('var f=(e,r=0,t=1)'),s.indexOf('var d=(e,r,t)=>')):s.slice(s.indexOf('var x=(a,r=0,t=1)'),s.indexOf('var R=(a,r,t)=>'));
 assert(prefix.includes('374761393') && prefix.includes('2.17') && prefix.includes('9.27'));
 return new Function(prefix+(old?';return {h:Z,n:H,b:R};':';return {h:$,n:O,b:H};'))()
});
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mask=0xffffffffn;
function h(x,y,s){let a=(BigInt(x)*374761393n+BigInt(y)*668265263n+BigInt(s)*1442695041n)&mask;a=((a^(a>>13n))*1274126177n)&mask;return Number(a^(a>>16n))/4294967295;}
function octave(x,z,foot,fx,fz,seed){
 const weight=1-smooth((foot*Math.max(fx,fz)-.2)/.3);
 if(weight<=0)return [0,0,0];
 let u=x*fx,v=z*fz,i=Math.floor(u),j=Math.floor(v);u-=i;v-=j;
 const su=smooth(u),sv=smooth(v),du=6*u*(1-u),dv=6*v*(1-v);
 const a=h(i,j,seed),b=h(i+1,j,seed),c=h(i,j+1,seed),d=h(i+1,j+1,seed);
 return [(mix(mix(a,b,su),mix(c,d,su),sv)-.5)*weight,mix(b-a,d-c,sv)*du*fx*weight,mix(c-a,d-b,su)*dv*fz*weight];
}
const sw=[.5,.27,.15,.08],freqs=[1,2.17,4.13,9.27],ss=[0,11,23,37];
function band(x,z,foot,fx,fz,seed){let v=[0,0,0];for(let i=0;i<4;i++){const o=octave(x,z,foot,fx*freqs[i],fz*freqs[i],seed+ss[i]);for(let k=0;k<3;k++)v[k]+=sw[i]*o[k]}return v;}
function model(x,z,foot){const broad=band(x,z,foot,1.4,1.4,266),weather=band(x,z,foot,3.4,3.4,92),fine=band(x,z,foot,22,21,74),pore=band(x,z,foot,85,83,152);
 const pit=clamp((-.14-pore[0])*7),gain=clamp(1+.72*broad[0]+.66*weather[0]+.4*fine[0]-.12*pit,.62,1.32);
 let gr=[weather[1]*.0036+fine[1]*.005,weather[2]*.0036+fine[2]*.005];
 if(pit>0&&pit<1)gr=gr.map((x,i)=>x+pore[i+1]*.0175);
 const r=Math.hypot(...gr);if(r>.27)gr=gr.map(x=>x*.27/r);
 const chroma=[1+.19*weather[0],1+.025*weather[0],1-.12*weather[0]];
 return {gain,gr,groups:[broad[0],weather[0],fine[0],pore[0]],pit,chroma};
}
// Compare target kernel against actual donor function, not a second synthetic fixture.
let n=0,maxHash=0,maxBand=0,maxGrad=0,continuity=0;const samples=[];
let seed=0x9e3779b9;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<1200;i++){
 const x=rng()*500-250,z=rng()*500-250,s=1+Math.floor(rng()*10000),f=.6+rng()*20;
 for(const e of d){
  const q=h(Math.floor(x),Math.floor(z),s);maxHash=Math.max(maxHash,Math.abs(q-e.h(Math.floor(x),Math.floor(z),s)));
  const a=band(x,z,0,f,f,s)[0]+.5;maxBand=Math.max(maxBand,Math.abs(a-e.b(x*f,z*f,s)));n++;
 }
 // derivative in physical metres (double precision CPU; finite differencing).
 const k=band(x,z,.008,3.4,3.4,s),eps=1e-6;
 const dx=(band(x+eps,z,.008,3.4,3.4,s)[0]-band(x-eps,z,.008,3.4,3.4,s)[0])/(eps*2);
 const dz=(band(x,z+eps,.008,3.4,3.4,s)[0]-band(x,z-eps,.008,3.4,3.4,s)[0])/(eps*2);
 maxGrad=Math.max(maxGrad,Math.abs(dx-k[1]),Math.abs(dz-k[2]));
 samples.push([x,z]);
}
assert.equal(maxHash,0);assert(maxBand<1e-11,maxBand);assert(maxGrad<1e-5,maxGrad);
// No lattice/terrain cell border or tile phase resets. Same world coordinate samples identical.
for(let i=-60;i<=60;i++){
 const z=i*.724+0.123;
 for(const x of [i*24,i*1.5,i/3.4]){const a=model(x-1e-7,z,.018),b=model(x+1e-7,z,.018);continuity=Math.max(continuity,Math.abs(a.gain-b.gain))}
}
assert(continuity<1e-5,continuity);
const stats=[];
for(const foot of [.001,.003,.01,.018,.025,.04,.08,.15,.35,.5,1]){
 const a=samples.map(([x,z])=>model(x,z,foot));const mean=a.reduce((x,y)=>x+y.gain,0)/a.length;
 const s=Math.sqrt(a.reduce((x,y)=>x+(y.gain-mean)**2,0)/a.length);
 const gstats=[0,1,2,3].map(i=>Math.sqrt(a.reduce((x,v)=>x+v.groups[i]**2,0)/a.length));
 assert(a.every(v=>Number.isFinite(v.gain)&&v.gain>=.62&&v.gain<=1.32&&Math.hypot(...v.gr)<.27000000001));
 stats.push({foot,gainStd:s,maxSlope:Math.max(...a.map(v=>Math.hypot(...v.gr))),groupRMS:gstats});
}
assert.deepEqual(stats.at(-1).groupRMS,[0,0,0,0]);assert.equal(stats.at(-1).gainStd,0);assert(stats[0].groupRMS[3]>.01&&stats[2].groupRMS[3]===0);
assert(stats.find(v=>v.foot===.018).groupRMS[2]>0);
let diff24=0,diff142=0;
for(const [x,z] of samples){
 const b=model(x,z,.02).gain;
 if(Math.abs(b-model(x+24,z,.02).gain)>1e-5)diff24++;
 if(Math.abs(b-model(x+1.42,z,.02).gain)>1e-5)diff142++;
}
assert(diff24>1190&&diff142>1190);
let maxStep=0; // compare continuous gradual footprint filtering, with fixed world samples (not temporal reseeding).
for(let f=.001;f<.4;f+=.0003){
 for(const [x,z] of samples.slice(0,40)){
 const a=model(x,z,f).gain,b=model(x,z,f+.00001).gain;maxStep=Math.max(maxStep,Math.abs(a-b));
 }
}
assert(maxStep<.003);
console.log(JSON.stringify({scope:'CPU math only; no WebGL/native/visual owner proof',status:'PASS_SCOPED_CPU_CANDIDATE',parent:manifest.parentSHA256,candidate:manifest.candidateSHA256,donorWorkerPins:roots.map(p=>sha(fs.readFileSync(p))),donorComparisons:n,hashMaxError:maxHash,unfilteredBandMaxError:maxBand,metricGradientFiniteDifferenceMaxError:maxGrad,boundaryAcrossChunkAndCellGainDelta:continuity,nonRepeatedSamples:{translation24m:diff24,translation1_42m:diff142,sampleCount:1200},footprint10umMaxGainStep:maxStep,stats},null,2));

