const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),path=require('node:path');
const roots=process.argv.slice(2,6),inventory=JSON.parse(fs.readFileSync(process.argv[6],'utf8')),manifest=JSON.parse(fs.readFileSync(process.argv[7],'utf8')),parent=fs.readFileSync(process.argv[8],'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
assert.equal(sha(parent),manifest.parentSHA256);
const donor=[];
for(let i=0;i<4;i++){
 const p=roots[i],s=fs.readFileSync(p,'utf8'),main=fs.readFileSync(path.join(path.dirname(p),'main.js'),'utf8');
 assert.equal(sha(s),inventory['a'+(i+1)].worker_sha256);assert.equal(sha(main),inventory['a'+(i+1)].main_sha256);
 assert(s.includes('rust-pipe')&&s.includes('4.2')&&s.includes('5.2')&&s.includes('67')&&s.includes('57')&&s.includes('.37')&&s.includes('.22'));
 // Source syntax (minified identifiers vary for a2).
 const old=i!==1,segment=s.slice(s.indexOf('var '),s.indexOf(old?'function W(':'function tt('));
 assert(segment.includes('2.13')&&segment.includes('4.87')&&segment.includes('1274126177'));
 donor.push(new Function(segment+(old?';return{h:N,f:F}':';return{h:_,f:G}'))());
 if(i===0)assert(main.includes('name:"forged antique brass",color:12358472')&&main.includes('name:"old copper",color:9195052'));
 if(i===2)assert(main.includes('polished brass wear on salvaged load edges",color:12753490'));
}
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(lo,hi,x)=>{x=clamp((x-lo)/(hi-lo));return x*x*(3-2*x)};
const mask=0xffffffffn,hu=(x,z,s)=>{let a=(BigInt(x)*374761393n+BigInt(z)*668265263n+BigInt(s)*1442695041n)&mask;a=((a^(a>>13n))*1274126177n)&mask;return a^(a>>16n)},h=(x,z,s)=>Number(hu(x,z,s))/4294967295;
function octave(x,z,f,fx,fz,seed){let w=1-smooth(.20,.50,f*Math.max(fx,fz));if(w<=0)return 0;
 let u=x*fx,v=z*fz,i=Math.floor(u),j=Math.floor(v);u-=i;v-=j;const su=smooth(0,1,u),sv=smooth(0,1,v);
 return (mix(mix(h(i,j,seed),h(i+1,j,seed),su),mix(h(i,j+1,seed),h(i+1,j+1,seed),su),sv)-.5)*w;
}
function fbm(x,z,f,fx,fz,seed){return octave(x,z,f,fx,fz,seed)*.53+octave(x,z,f,fx*2.13,fz*2.13,seed+11)*.28+octave(x,z,f,fx*4.87,fz*4.87,seed+27)*.13+octave(x,z,f,fx*11,fz*11,seed+43)*.06}
let count=0,maxHash=0,maxErr=0;let seed=0x2b4d16f9;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<1200;i++){
 const x=rng()*500-250,z=rng()*50-25,s=1+Math.floor(rng()*65000),fx=4.2+rng()*67,fz=2+rng()*55;
 for(const d of donor){maxHash=Math.max(maxHash,Math.abs(h(Math.floor(x),Math.floor(z),s)-d.h(Math.floor(x),Math.floor(z),s)));maxErr=Math.max(maxErr,Math.abs(.5+fbm(x,z,0,fx,fz,s)-d.f(x*fx,z*fz,s)));count++}
}
assert.equal(maxHash,0);assert(maxErr<1e-11,maxErr);
// Use the actual source height()/hash() and exact ruin anchor geometry, not a synthetic object.
const seg=parent.slice(parent.indexOf('const V3=Float32Array'),parent.indexOf('// World-data functions'));
const {height,hash}=new Function(seg+';return {height,hash}')();
assert(parent.includes('bool metal=artClass==1;')&&parent.includes('gl.uniform1i(u.artClass,1);for(let i=0;i<24;i++)'));
function family(x,z){let ax=Math.floor(Math.fround(x)*4+.5),az=Math.floor(Math.fround(z)*4+.5),v=h(ax,az,271);return{key:ax+','+az,type:v<.26?'copper':v<.52?'brass':'steel',seed:Number(hu(ax,az,73)&65535n),v}}
function material(x,y,z,anchor,foot,vC){
 const a=family(...anchor),p=(x+z)*.70710678,fade=1-smooth(.07,.22,foot);
 const m=.5+fbm(p,y,foot,4.2,5.2,a.seed+29),st=.5+fbm(p,y,foot,31,2,a.seed+44),fine=.5+fbm(p,y,foot,67,57,a.seed+83);
 const B=clamp((m-.46)*4+(st-.47)*1.65+.04),oxide=smooth(.37,.59,B),transition=1-clamp(Math.abs(B-.45)*10);
 const edge=Math.max(0,1-Math.abs((y*2-Math.floor(y*2))-.5)*2)**12,wear=(1-oxide)*clamp(edge*.94+Math.max(0,fine-.55)*1.5);
 const raw=a.type==='copper'?[140/255,78/255,44/255]:a.type==='brass'?[194/255,154/255,82/255]:[.48,.58,.63];
 const tarnish=a.type==='copper'?[.14,.33,.28]:a.type==='brass'?[.28,.24,.12]:[115/255,69/255,46/255];
 const color=vC.map((v,i)=>mix(v,clamp(mix(mix(v,raw[i],.055+.52*wear),tarnish[i],oxide*.66)*(1-transition*.20)),fade));
 const rough=mix(mix(.62,.94,oxide),.38,wear);
 return {color,rough,oxide,wear,fade,specPower:mix(32,mix(65,9,rough),fade),specAmp:mix(.3,mix(.20,.60,wear)*(1-.65*oxide),fade),localPower:mix(36,mix(70,10,rough),fade),localAmp:mix(.48,mix(.24,.70,wear)*(1-.65*oxide),fade)};
}
const states=[[0,0],[-7.139483048634304,-8.476292935097966],[-9.286875336497678,-11.025766889235582]];
let instances=[],counts={steel:0,copper:0,brass:0},samples=[],keys=new Set();
for(const [px,pz] of states){
 for(let i=0;i<24;i++){
  let x=Math.floor(px/9)*9+Math.cos(i*2.39996)*((i%6)+1)*9,z=Math.floor(pz/9)*9+Math.sin(i*2.39996)*((i%6)+1)*9,ground=height(x,z);
  if(ground===null)continue;
  let a=family(x,z);if(!keys.has(a.key)){counts[a.type]++;keys.add(a.key);instances.push({family:a.type,key:a.key});}
  let sc=.7+hash(i,2)*.5;
  for(let side=0;side<6;side++)for(let j=0;j<19;j++){
   const t=side*Math.PI/3,T=(side+1)*Math.PI/3,k=(j%5+.5)/5;
   const X=mix(Math.cos(t),Math.cos(T),k)*.35,Z=mix(Math.sin(t),Math.sin(T),k)*.35;
   let wx=x+sc*(Math.cos(i)*X+Math.sin(i)*Z),wz=z+sc*(-Math.sin(i)*X+Math.cos(i)*Z),wy=ground+sc*2.5*(j+.5)/19;
   samples.push({x:wx,y:wy,z:wz,anchor:[x,z],vC:side%2?[.18,.35,.37]:[.10,.23,.30]});
  }
 }
}
assert(Object.values(counts).every(v=>v>=3),counts);
let near=samples.map(s=>material(s.x,s.y,s.z,s.anchor,.025,s.vC)),far=samples.map(s=>material(s.x,s.y,s.z,s.anchor,.30,s.vC));
assert(far.every((v,i)=>v.color.every((x,j)=>x===samples[i].vC[j])&&v.specPower===32&&v.specAmp===.3&&v.localPower===36&&v.localAmp===.48));
assert(near.every(v=>v.color.every(x=>x>=0&&x<=1)&&v.rough>=.379999&&v.rough<=.940001&&v.oxide>=0&&v.oxide<=1&&v.wear>=0&&v.wear<=1));
const aged=near.filter(v=>v.oxide>.70),polished=near.filter(v=>v.wear>.55&&v.oxide<.25);
const avg=(a,k)=>a.reduce((x,v)=>x+v[k],0)/a.length;
assert(aged.length>50&&polished.length>50&&avg(polished,'rough')<avg(aged,'rough')&&avg(polished,'specPower')>avg(aged,'specPower')&&avg(polished,'specAmp')>avg(aged,'specAmp'));
let step=0;
for(let f=.005;f<.3;f+=.0005)for(const s of samples.slice(0,30)){
 const a=material(s.x,s.y,s.z,s.anchor,f,s.vC),b=material(s.x,s.y,s.z,s.anchor,f+.00001,s.vC);
 for(let i=0;i<3;i++)step=Math.max(step,Math.abs(a.color[i]-b.color[i]));
}
assert(step<.004,step);
console.log(JSON.stringify({scope:'CPU math of existing class1 metal-like ruins only; no native or artist proof',status:'PASS_SCOPED_CPU_CANDIDATE',parent:manifest.parentSHA256,candidate:manifest.candidateSHA256,donorComparisons:count,hashMaxError:maxHash,unfilteredFbmMaxError:maxErr,actualUniqueAnchors:keys.size,families:counts,actualSurfaceSamples:samples.length,farNeutralSamples:far.length,nearOxidized:{count:aged.length,roughAvg:avg(aged,'rough'),specPowerAvg:avg(aged,'specPower'),specAmpAvg:avg(aged,'specAmp')},nearPolished:{count:polished.length,roughAvg:avg(polished,'rough'),specPowerAvg:avg(polished,'specPower'),specAmpAvg:avg(polished,'specAmp')},footprint10umMaxColorStep:step},null,2));

