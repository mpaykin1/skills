const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const donors=process.argv.slice(2,6),inv=JSON.parse(fs.readFileSync(process.argv[6],'utf8')),build=JSON.parse(fs.readFileSync(process.argv[7],'utf8')),parent=fs.readFileSync(process.argv[8],'utf8'),candidate=fs.readFileSync(process.argv[9],'utf8'),prior=JSON.parse(fs.readFileSync(process.argv[10],'utf8'));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');assert.equal(sha(parent),build.parentSHA256);assert.equal(sha(candidate),build.candidateSHA256);
donors.forEach((p,i)=>{const s=fs.readFileSync(p,'utf8');assert.equal(sha(s),inv['a'+(i+1)].main_sha256);assert(s.includes('gl_PointSize *= ( scale / - mvPosition.z )'));if(i===3)assert(s.includes('size:.038,transparent:!0,opacity:.38,depthWrite:!1'));if(i===1)assert(s.includes('rain independent source ray audit'))});
const parentBlock=parent.slice(parent.indexOf('const V3=Float32Array'),parent.indexOf('function shader('));
const {hash,perspective,lookAt,multiply}=new Function(parentBlock.replace(/const CHUNK=24[\s\S]*/,'')+';return{hash,perspective,lookAt,multiply}')(); 
// Exact original source positions and vertex trajectory; no extra source instances.
const init="let particles=[];for(let i=0;i<140;i++){let x=(hash(i,1)-.5)*180,z=(hash(i,2)-.5)*180,y=4+hash(i,3)*13;particles.push(x,y,z)}";
const track="vec3 p=pos;p.x+=sin(time*.7+pos.z)*.75;p.y+=sin(time*1.3+pos.x)*.55;p.z+=cos(time*.6+pos.x)*.65;vec4 v=vp*vec4(p,1.);";
assert(parent.includes(init)&&candidate.includes(init)&&parent.includes(track)&&candidate.includes(track));
const positions=new Function('const hash='+hash.toString()+';'+init+';return new Float32Array(particles)')();
const f32SHA=sha(Buffer.from(positions.buffer));assert.equal(positions.length,420);
function seedOf(id){let v=(Math.imul(id,747796405)+2891336453)>>>0;v=Math.imul(v^(v>>>16),2246822519)>>>0;v=(v^(v>>>13))>>>0;return(v&1023)/1023;}
function metric(s,depth,viewH){let focal=viewH*.8660254037844386;return{core:Math.min(3.2,(.026+.024*s)*focal/Math.max(3,depth)),halo:Math.min(8,(.17825+.10850*s)*focal/Math.max(3,depth))}}
const diam=Array.from({length:140},(_,i)=>.026+.024*seedOf(i));const median=diam.slice().sort((a,b)=>a-b)[70];
function actual(id,t){const x=positions[id*3],y=positions[id*3+1],z=positions[id*3+2];return [x+Math.sin(t*.7+z)*.75,y+Math.sin(t*1.3+x)*.55,z+Math.cos(t*.6+x)*.65]}
function project(vp,p){return Array.from({length:4},(_,i)=>vp[i]*p[0]+vp[4+i]*p[1]+vp[8+i]*p[2]+vp[12+i])}
const states=prior.runs[0].captures,scopes={};
for(const [tag,W,H] of [['L',640,360],['P',390,640]]){
 let rows=[],ratios=0,inside=0;
 for(const [k,c] of Object.entries(states)){
  const g=c.state.game,t=Math.max(0,c.state.ticks-1)/60,VP=multiply(perspective(Math.PI/3,W/H,.05,160),lookAt(g.cam,[g.x,g.y+1.5,g.z]));
  const visible=[];
  for(let id=0;id<140;id++){
   const v=project(VP,actual(id,t));
   if(v[3]<=0||Math.abs(v[0])>v[3]||Math.abs(v[1])>v[3]||Math.abs(v[2])>v[3])continue;
   const m=metric(seedOf(id),v[3],H);inside++;
   const rr=metric(seedOf(id),v[3],H*1.5);
   if(m.core<3.2&&rr.core<3.2){assert(Math.abs(rr.core/m.core-1.5)<1e-12);ratios++;}
   if(m.halo<8&&rr.halo<8){assert(Math.abs(rr.halo/m.halo-1.5)<1e-12);ratios++;}
   visible.push({depth:v[3],core:m.core,halo:m.halo});
  }
  const near=visible.filter(v=>v.depth<25),far=visible.filter(v=>v.depth>=45);
  rows.push({phase:k,projectedInFrustum:visible.length,near:near.length,far:far.length,nearMeanCore:near.length?near.reduce((s,x)=>s+x.core,0)/near.length:null,farMeanCore:far.length?far.reduce((s,x)=>s+x.core,0)/far.length:null});
 }
 assert(inside>100&&ratios>100&&rows.some(r=>r.near>0&&r.far>0&&r.nearMeanCore>r.farMeanCore));
 scopes[tag]={samples:inside,uncappedMetricScaleChecks:ratios,rows};
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
function energy(c,h,ox,oy){const sc=Math.max(.58,c*.35),sh=Math.max(.58,h*.27),support=3.1*Math.max(sc,sh)+.5;let total=0;let bound=2*Math.ceil(support)+1;assert(bound<=19&&bound>=3);
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
  const x=i-ox,y=j-oy,r2=x*x+y*y,r=Math.sqrt(r2),core=.50*Math.min(1,c*c/.5184)*Math.exp(-.5*r2/(sc*sc)),halo=.22*Math.min(1,h*h/1.5625)*Math.exp(-.5*r2/(sh*sh));
  const alpha=Math.min(.72,(core+halo)*(1-smooth(support-.5,support,r)));total+=alpha;
 }
 return total;
}
let maxSubpixelEnergySwing=0,comparisons=0;
for(let k=0;k<80;k++){
 const h=.07*Math.pow(8/.07,k/79);
 for(const s of [0,.25,.5,.75,1]){
  const c=Math.min(3.2,h*(.026+.024*s)/(.17825+.10850*s));let vals=[];
  for(let x=0;x<9;x++)for(let y=0;y<9;y++)vals.push(energy(c,h,x/9,y/9));
  const avg=vals.reduce((s,x)=>s+x,0)/vals.length;const swing=(Math.max(...vals)-Math.min(...vals))/avg;
  maxSubpixelEnergySwing=Math.max(maxSubpixelEnergySwing,swing);comparisons+=vals.length;
 }
}
assert(maxSubpixelEnergySwing<.012);
console.log(JSON.stringify({status:'PASS_SCOPED_CPU_CANDIDATE',scope:'Actual original 140 source points, GLSL metric projection and analytic alpha kernel CPU proof only; no native temporal or art claim',parent:build.parentSHA256,candidate:build.candidateSHA256,sourcePointBufferFloat32SHA256:f32SHA,sourceTrajectoryIdentical:true,physicalCoreDiameterMeters:{min:Math.min(...diam),max:Math.max(...diam),median},donorWorldMetricMarker:.038,projectedActualInFrustum:scopes,subpixelKernelTrials:comparisons,maxRelativeSubpixelEnergySwing:maxSubpixelEnergySwing},null,2));

