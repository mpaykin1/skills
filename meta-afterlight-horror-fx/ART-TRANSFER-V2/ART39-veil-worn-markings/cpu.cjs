const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const old=fs.readFileSync(process.argv[2],'utf8'),source=fs.readFileSync(process.argv[3],'utf8'),B=JSON.parse(fs.readFileSync(process.argv[4]+'/build.json','utf8'));assert.equal(sha(old),B.sourceSHA256);assert.equal(sha(source),B.candidateSHA256);
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));assert.equal(old.slice(old.indexOf('function vertex(')),source.slice(source.indexOf('function vertex(')));
const P=new Function(slice(old,'const V3=Float32Array','function shader(')+';const STEP=1.5;'+slice(old,'function pcSite(','function pcSites(')+';return {site:pcSite,model};')();
const im=Math.imul,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(x,z,s){let a=(im(x,374761393)+im(z,668265263)+im(s,1442695041))>>>0;a=im(a^(a>>>13),1274126177)>>>0;return (a^(a>>>16))>>>0;}
function lattice(x,z,s){return hash(x,z,s)/4294967295}
function oct(p,foot,fx,fy,seed){let w=1-smooth(.20,.50,foot*Math.max(fx,fy));if(w<=0)return 0;let x=p[0]*fx,z=p[1]*fy,i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (mix(mix(lattice(i,j,seed),lattice(i+1,j,seed),u),mix(lattice(i,j+1,seed),lattice(i+1,j+1,seed),u),v)-.5)*w}
function band(p,foot,fx,fy,s){return .53*oct(p,foot,fx,fy,s)+.28*oct(p,foot,fx*2.13,fy*2.13,s+11)+.13*oct(p,foot,fx*4.87,fy*4.87,s+27)+.06*oct(p,foot,fx*11,fy*11,s+43)}
const masks=[63,6,91,79,102,109,125,7,127,111],segments=[[-.022,.091,.022,.091],[.027,.080,.027,.012],[.027,-.012,.027,-.080],[.022,-.091,-.022,-.091],[-.027,-.080,-.027,-.012],[-.027,.012,-.027,.080],[-.022,0,.022,0]];
function seg(x,y,a,b,c,d){let X=c-a,Y=d-b,t=clamp(((x-a)*X+(y-b)*Y)/(X*X+Y*Y),0,1);return Math.hypot(x-a-X*t,y-b-Y*t)}
function digit(x,y,d){let v=1;for(let i=0;i<7;i++)if(masks[d]&(1<<i))v=Math.min(v,seg(x,y,...segments[i]));return v}
function dist(x,y,code){return Math.min(seg(x+.08,y,-.028,.091,0,-.091),seg(x+.08,y,.028,.091,0,-.091),digit(x,y,Math.floor(code/10)),digit(x-.08,y,code%10))}
function mark(x,y,foot,seed,code,oxide){
 const dd=dist(x,y,code),aa=clamp(foot*.66,.0012,.019),ink=1-smooth(.008-aa,.008+aa,dd);
 if(ink<=0)return [0,0,0,0];
 let q=[x+(seed&255)*.013,y+((seed>>>8)&255)*.017],b=.5+oct(q,foot,7,5,seed+601),m=.5+oct(q,foot,24,17,seed+621),f=.5+oct(q,foot,76,89,seed+641),run=smooth(.56,.78,.5+oct(q,foot,30,2.5,seed+661));
 const threshold=.390+.10*oxide+.075*run,field=b*.63+m*.25+f*.12,survive=smooth(threshold-.035,threshold+.035,field),slope=(((seed>>>5)&31)/31-.5)*1.20,level=(((seed>>>10)&31)/31-.5)*.135,scuff=1-smooth(.004,.019,Math.abs(y-level-x*slope));
 return [ink*survive*(1-scuff*.82)*(1-smooth(.035,.105,foot)),ink,field,threshold];
}
const all=[],codes=new Set();let siteCount=0,markedSites=0,faces=0,unmarkedSites=0;
for(let cx=-6;cx<=6;cx++)for(let cz=-6;cz<=6;cz++)for(let i=0;i<24;i++){
 const q=P.site(cx,cz,i);if(!q)continue;siteCount++;
 const M=P.model(q.x,q.g,q.z,q.s,q.i),ax=Math.floor(M[12]*4+.5),az=Math.floor(M[14]*4+.5),slot=hash(ax,az,181),code=hash(ax,az,193)%100,seed=hash(ax,az,73)&65535,primary=Math.floor(slot/5)%3*2;
 const active=slot%5!==0?[primary,...(slot%11===0?[(primary+2)%6]:[])]:[];
 if(active.length){markedSites++;faces+=active.length;codes.add(code);for(const v of active)all.push({M,ax,az,seed,code,side:v})}else unmarkedSites++;
 for(const v of active){assert(v%2===0);assert(v!==1&&v!==3&&v!==5)}
}
assert.equal(siteCount,4017);assert(markedSites<siteCount&&markedSites>siteCount*.6&&faces<siteCount*1.1&&codes.size===100);
function oxideAt(q,x,y,foot=0){
 const p=q.side*Math.PI/3,r=(q.side+1)*Math.PI/3,u=x/.35+.5,px=.35*((1-u)*Math.cos(p)+u*Math.cos(r)),pz=.35*((1-u)*Math.sin(p)+u*Math.sin(r)),M=q.M,W=[M[0]*px+M[8]*pz+M[12],M[5]*(y+1.61)+M[13],M[2]*px+M[10]*pz+M[14]],uv=[(W[0]+W[2])*.70710678,W[1]],s=q.seed;
 let a=.5+band(uv,foot,4.2,5.2,s+29),b=.5+band(uv,foot,31,2,s+44),B=clamp((a-.46)*4+(b-.47)*1.65+.04,0,1);return smooth(.37,.59,B)
}
let retain=[],partial=0,under=0,over=0,inkSamples=0,retainedSamples=0,scuffSamples=0,erasedSamples=0,maxOutside=0,meanOxide=0,meanNoOxide=0,meanFar=0,checks=0;
const N=128;
for(let k=0;k<N;k++){
 const q=all[Math.floor(k*(all.length-1)/(N-1))],s=q.seed+q.side*1327;let b=0,z=0;
 for(let iy=0;iy<96;iy++)for(let ix=0;ix<96;ix++){
  const x=-.138+(ix+.5)*.276/96,y=-.129+(iy+.5)*.258/96;
  if(dist(x,y,q.code)>.0092)continue;
  const oxide=oxideAt(q,x,y);let [a,d]=mark(x,y,0,s,q.code,oxide);if(d<=0)continue;
  b+=d;z+=a;inkSamples++;if(a>=.55*d)retainedSamples++;if(a<=.15*d)erasedSamples++;
  let A=mark(x,y,0,s,q.code,0)[0];meanOxide+=a;meanNoOxide+=A;assert(a<=A+1e-12);
  assert(mark(x,y,.106,s,q.code,oxide)[0]===0);checks++;
 }
 assert(b>0);const ratio=z/b;retain.push(ratio);if(ratio>.18&&ratio<.86)partial++;if(ratio<=.18)under++;if(ratio>=.86)over++;
}
retain.sort((a,b)=>a-b);assert(partial>N*.65);assert(under+over+partial===N);assert(meanOxide<meanNoOxide);
console.log(JSON.stringify({status:'PASS_CPU_SOURCE_LOCAL_MARKINGS',source:B.sourceSHA256,candidate:B.candidateSHA256,actualSampleSites:siteCount,markedSites,unmarkedSites,markedFaces:faces,possibleDarkFaces:siteCount*3,distinctSerialCodes:codes.size,actualDetailedFaceSamples:N,totalInkSamples:inkSamples,retainedSamples,erasedSamples,partialFaces:partial,lowSurvivalFaces:under,highSurvivalFaces:over,minSurvival:retain[0],medianSurvival:retain[64],maxSurvival:retain.at(-1),meanSurvival:retain.reduce((a,b)=>a+b,0)/N,oxideReducesCoverage:meanOxide<meanNoOxide,pixelFootFadeZeroChecks:checks,sourceGeometryAndPhysicsExact:true,scope:'Actual source site anchors/instances and local procedural stencil CPU mirror. GLSL float rounding, final visibility and exact outside mask require native proof.'},null,2));
