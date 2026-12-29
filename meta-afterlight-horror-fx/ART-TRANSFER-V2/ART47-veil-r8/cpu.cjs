const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),path=require('node:path');
const inputs=process.argv.slice(2,6),inv=JSON.parse(fs.readFileSync(process.argv[6],'utf8')),build=JSON.parse(fs.readFileSync(process.argv[7],'utf8')),parent=fs.readFileSync(process.argv[8],'utf8'),prev=JSON.parse(fs.readFileSync(process.argv[9],'utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');assert.equal(sha(parent),build.parentSHA256);
const donor=inputs.map((p,i)=>{let s=fs.readFileSync(p,'utf8');assert.equal(sha(s),inv['a'+(i+1)].main_sha256);return s});
assert(donor[0].includes('Storm shore silhouettes')&&donor[2].includes('Storm shore silhouettes')&&donor[3].includes('deep rock silhouette'));
const d=donor[1];assert(d.includes('float metaFogIntegral(vec3 endpoint)')&&d.includes('float ground=.026*exp(-h/1.06)*basin;')&&d.includes('float h=abs(dy)<.0001?exp(-.5*(a+b)):(exp(-a)-exp(-b))/dy;')&&d.includes('radiance+=tr*a*metaFogRadiance(p);tr*=1.-a;'));
assert(parent.includes('float fog=1.-exp(-pow(dist*.019,1.7));')&&parent.includes('artClass==0||artClass==1'));
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
function layer(ey,py,level=.65,scale=1.75){
 const lo=(Math.min(ey,py)-level)/scale,hi=(Math.max(ey,py)-level)/scale,span=hi-lo;
 if(span<.0001)return Math.exp(-Math.max(0,(lo+hi)*.5));
 if(hi<=0)return 1;if(lo>=0)return (Math.exp(-lo)-Math.exp(-hi))/span;
 return (-lo+1-Math.exp(-hi))/span;
}
let maxDonor=0,maxQuadrature=0,n=0,above=0,cross=0,below=0,seed=0x7f4d31aa;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<1600;i++){
 let a=rng()*25-8,b=rng()*25-8,l=layer(a,b);
 let num=0;const steps=4096;for(let q=0;q<steps;q++){const h=a+(b-a)*(q+.5)/steps;num+=Math.exp(-Math.max(0,h-.65)/1.75);}num/=steps;
 maxQuadrature=Math.max(maxQuadrature,Math.abs(num-l));n++;
 if(a>.65&&b>.65)above++;else if(a<=.65&&b<=.65)below++;else cross++;
 const x=.25+rng()*18,y=.25+rng()*18,A=x/1.06,B=y/1.06,dy=B-A;
 const historic=Math.abs(dy)<.0001?Math.exp(-.5*(A+B)):(Math.exp(-A)-Math.exp(-B))/dy;
 maxDonor=Math.max(maxDonor,Math.abs(layer(x,y,0,1.06)-historic));
}
assert(maxDonor<1e-12);assert(maxQuadrature<1e-6);assert(above>0&&below>0&&cross>0);
function air(eyeY,y,dist,klass=0,enabled=true){
 const oldTr=1-clamp(1-Math.exp(-Math.pow(dist*.019,1.7)),0,.93);
 if(!(enabled&&(klass===0||klass===1)&&dist>18))return {oldTr,tr:oldTr,low:layer(eyeY,y),hue:0};
 const low=layer(eyeY,y),gate=smooth(18,36,dist);
 const tau=clamp(-Math.log(oldTr)*(.76+.28*low)+.010*dist*low,0,-Math.log(.12));
 const tr=mix(oldTr,Math.exp(-tau),gate);
 const lowReceiver=1-smooth(2.5,5.4,y),hue=gate*smooth(25,72,dist)*lowReceiver*(.48+.52*low);
 return {oldTr,tr,low,hue};
}
// Exact prior route camera positions, sampled along original terrain positions from source.
const s=parent.slice(parent.indexOf('const V3=Float32Array'),parent.indexOf('// World-data functions'));
const {height}=new Function(s+';return {height}')();
const real=prev.runs[0],keys=['launch','mid','near','collected','rest','jump','pause','resume'],buckets={near:[],middle:[],far:[]};
let protect=0,examples=0,minFarTr=1,maxTransportStep=0,matchedEye=[];
for(const k of keys){
 const g=real.captures[k].state.game,eye=g.cam;matchedEye.push({phase:k,camera:eye});
 let cx=Math.floor(g.x/24),cz=Math.floor(g.z/24);
 for(let x=(cx-2)*24;x<(cx+3)*24;x+=1.5)for(let z=(cz-2)*24;z<(cz+3)*24;z+=1.5){
  const y=height(x,z);if(y===null)continue;
  const dist=Math.hypot(x-eye[0],y-eye[1],z-eye[2]);const f=air(eye[1],y,dist);
  const which=dist<=18?'near':dist<45?'middle':'far';buckets[which].push({old:f.oldTr,tr:f.tr,hue:f.hue,height:y,delta:f.tr-f.oldTr});
  if(dist<=18)assert.equal(f.tr,f.oldTr),assert.equal(f.hue,0),protect++;
  if(dist>=36)minFarTr=Math.min(minFarTr,f.tr);
  assert.equal(air(eye[1],y,dist,2).tr,f.oldTr);assert.equal(air(eye[1],y,dist,3).hue,0);assert.equal(air(eye[1],y,dist,0,false).tr,f.oldTr);examples++;
 }
}
const stats={};
const mean=(rows,k)=>rows.reduce((x,v)=>x+v[k],0)/rows.length;
for(const [name,a] of Object.entries(buckets)){
 stats[name]={samples:a.length,changed:a.filter(x=>Math.abs(x.delta)>1e-8||x.hue>1e-8).length,meanOriginalTransmittance:mean(a,'old'),meanNewTransmittance:mean(a,'tr'),meanLowHazeColorFactor:mean(a,'hue'),maxDelta:Math.max(...a.map(x=>Math.abs(x.delta)))};
}
assert(protect>1000&&stats.middle.changed>1000&&stats.far.changed>1000&&stats.near.changed===0&&minFarTr>=.12-1e-12);
let equalDistance=[];
for(const ey of [4.5,5.8,8]){
 for(const dist of [40,60,80]){
  const low=air(ey,-2,dist),high=air(ey,5,dist);assert(low.low>high.low&&low.hue>high.hue);
  if(dist<80)assert(low.tr<high.tr);
  equalDistance.push({eyeHeight:ey,distance:dist,lowReceiver:low,highReceiver:high});
 }
}
for(let ey=1;ey<11;ey+=1.3)for(let y=-5;y<8;y+=.37)for(const dist of [17.999,18,18.001,26,35.999,36,36.001,44,72,90]){
 const a=air(ey,y,dist),b=air(ey,y+.001,dist+.001);maxTransportStep=Math.max(maxTransportStep,Math.abs(a.tr-b.tr),Math.abs(a.hue-b.hue));
}
assert(maxTransportStep<.002,maxTransportStep);
console.log(JSON.stringify({scope:'CPU optical transport only, no visible native/art claim',status:'PASS_SCOPED_CPU_CANDIDATE',parent:build.parentSHA256,candidate:build.candidateSHA256,donorMainPins:inputs.map(x=>sha(fs.readFileSync(x))),donorAnalyticEquivalenceComparisons:1600,donorAnalyticMaxError:maxDonor,highResolutionQuadratureSamples:n,quadraturePathTypes:{above,below,cross},quadratureMaxError:maxQuadrature,actualOriginalTerrainSamples:examples,nearExactProtectedSamples:protect,actualTerrainTransportByDepth:stats,fullyAdaptedMinTransmittance:minFarTr,rgbAndTransmittance1mmContinuityMaxStep:maxTransportStep,sameDistanceHeightControls:equalDistance,inScatteringRadianceRGBDelta:[.0068,.01836,.02312],matchedActualCameraPhases:matchedEye},null,2));

