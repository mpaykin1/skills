const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const base=fs.readFileSync(process.argv[2],'utf8'),candidate=fs.readFileSync(process.argv[3],'utf8'),off=fs.readFileSync(process.argv[4],'utf8'),dir=process.argv[5],B=JSON.parse(fs.readFileSync(dir+'/build.json','utf8'));
assert.equal(sha(base),B.sourceSHA256);assert.equal(sha(candidate),B.candidateSHA256);assert.equal(sha(off),B.qaOffSHA256);
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
const defs=slice(base,'const V3=Float32Array','function shader('),tris=slice(base,'function vertex(','function makeBuffer('),ground=slice(base,'// Contact bottom follows','let ruinGroundCell='),contactCode=slice(candidate,'// Conservative source orb envelope','function safeCheckpoint(');
const init="let p={x:0,z:0,y:(surface(0,0)??0)+.35,vy:0,vx:0,vz:0,ground:true},lastSafe={x:0,z:0},active=true,keys=new Set(),touch={mx:0,my:0},yaw=.7,jumpQueued=false,dead=false,won=false,t=0,fadeTimer=0,winTimer=0;"+
"const shards={children:Array.from({length:6},()=>({className:''}))},$=()=>({style:{}}),saveProgress=()=>{},updateText=()=>{},setTimeout=()=>0,clearTimeout=()=>{},openMenu=()=>{},syncPlay=()=>{},vp={win(){}};"+
"function releaseInput(){keys.clear();touch.mx=touch.my=0;jumpQueued=false;p.vx=p.vz=0}";
const expose="return {step:(K,Y=.7,dt=1/60,jump=false)=>{keys=new Set(K);yaw=Y;jumpQueued=jump;t+=dt;move(dt);return {p:{...p},collected:targets.filter(q=>q.done).length,lastSafe:{...lastSafe},won}},height,surface,hash,model,pcSite,pcCollider,pcClosest,pcSweepPoly,pcFirstHit,pcVertical,pcRegions,pcBottomUnderDisk,PC_R,PC_LO,PC_HI,pcCache,pcSiteCache,targets};";
const make=(src,use)=>new Function(defs+';const STEP=1.5,gl=true;'+tris+(src.includes('const PILLAR_BEVEL_H=')?slice(src,'// Actual radial/axial inset slope','const ruinMesh='):'')+slice(src,'// Contact bottom follows','let ruinGroundCell=')+contactCode.replace('PILLAR_COLLISION=true','PILLAR_COLLISION='+use)+slice(src,'function safeCheckpoint(','const shards=$')+init+slice(src,'function move(dt)','function draw(mesh,world)')+expose)();
const original=make(base,false),disabled=make(off,false),fixed=make(candidate,true);
let ordinary=0;
for(const [count,keys,jump] of [[75,['w'],false],[65,['w'],false],[40,['w'],false],[10,[],false],[8,[],true],[6,[],false]]){
 for(let j=0;j<count;j++){
  const a=original.step(keys,.7,1/60,jump&&j===0),b=disabled.step(keys,.7,1/60,jump&&j===0),c=fixed.step(keys,.7,1/60,jump&&j===0);
  assert.deepEqual(a,b);assert.deepEqual(a,c);ordinary++;
 }
}
assert.equal(ordinary,204);
const E=make(base,false),O=make(off,false),P=make(candidate,true);
const bodyR=.29*1.25,bodyLo=.4-.08-.38*1.25,bodyHi=.4+.08+.68*1.25;
assert(Math.abs(P.PC_R-bodyR-.001)<1e-12&&Math.abs(P.PC_LO-bodyLo+.001)<1e-12&&Math.abs(P.PC_HI-bodyHi-.001)<1e-12);
// Actual authored orb geometry and the exact source animated model transform.
const orb=base.slice(base.indexOf('function orb(){'),base.indexOf('const playerMesh='));
const verts=new Function(defs+';'+tris+'function makeBuffer(a){return a}'+orb+';return Float32Array.from(orb());')();
let bodyVertexChecks=0,maxRadial=0,minY=Infinity,maxY=-Infinity;
for(let phase=0;phase<720;phase++){const t=phase/60,M=P.model(0,.4+Math.sin(t*4)*.08,0,1.25,t*.3);
 for(let k=0;k<verts.length;k+=9){const x=M[0]*verts[k]+M[8]*verts[k+2],z=M[2]*verts[k]+M[10]*verts[k+2],y=M[5]*verts[k+1]+M[13];maxRadial=Math.max(maxRadial,Math.hypot(x,z));minY=Math.min(minY,y);maxY=Math.max(maxY,y);assert(Math.hypot(x,z)<P.PC_R&&y>P.PC_LO&&y<P.PC_HI);bodyVertexChecks++}}
function signedDistance(Q,x,z){
 let outside=false,best=Infinity,edge=Infinity;for(let i=0;i<Q.length;i++){
  const a=Q[i],b=Q[(i+1)%Q.length],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;if(L<1e-20)continue;
  const side=(dx*(z-a[1])-dz*(x-a[0]))/Math.sqrt(L);if(side<0)outside=true;edge=Math.min(edge,side);
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L));best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));
 }return outside?best:-edge;
}
function audit(F,p){
 let max=0,minClear=Infinity,centerInside=0,near=0;
 for(let i=0;i<24;i++){
  const site=F.pcSite(Math.floor(p.x/9),Math.floor(p.z/9),i);if(!site||Math.hypot(p.x-site.x,p.z-site.z)>site.s*.35+bodyR+.05)continue;
  const c=F.pcCollider(site);if(p.y+bodyLo>=c.topY||p.y+bodyHi<=c.minY)continue;
  const d=signedDistance(c.foot,p.x,p.z);max=Math.max(max,bodyR-d);minClear=Math.min(minClear,d-bodyR);centerInside+=Number(d<0);near++;
 }return {penetration:Math.max(0,max),minClear,centerInside,near};
}
const oldTrace=[],newTrace=[];let oldInside=0,oldBody=0,newInside=0,newBody=0,oldWorst=0,newWorst=0,minClear=Infinity;
for(let i=0;i<128;i++){
 const a=E.step(['d'],0),o=O.step(['d'],0),b=P.step(['d'],0);assert.deepEqual(a,o);
 const A=audit(E,a.p),C=audit(P,b.p);oldInside+=Number(A.centerInside>0);oldBody+=Number(A.penetration>1e-6);newInside+=Number(C.centerInside>0);newBody+=Number(C.penetration>1e-6);oldWorst=Math.max(oldWorst,A.penetration);newWorst=Math.max(newWorst,C.penetration);minClear=Math.min(minClear,C.minClear);
 oldTrace.push(a);newTrace.push(b);
}
assert.equal(oldInside,4);assert(oldBody>0);assert.equal(newInside,0);assert.equal(newBody,0);assert(minClear>=.00099);
const endApproach=newTrace.at(-1).p;let last=endApproach,sustainMax=0,slideMaxStep=0,bodyBad=0;
for(let i=0;i<45;i++){const a=P.step(['d'],0).p,C=audit(P,a);bodyBad+=Number(C.penetration>1e-6);sustainMax=Math.max(sustainMax,Math.hypot(a.x-endApproach.x,a.z-endApproach.z));last=a}
assert(sustainMax<.001);
const startSlide=last;for(let i=0;i<45;i++){const a=P.step(['d','s'],0).p,C=audit(P,a);bodyBad+=Number(C.penetration>1e-6);slideMaxStep=Math.max(slideMaxStep,Math.hypot(a.x-last.x,a.z-last.z));last=a}
const endSlide=last;assert(endSlide.z-startSlide.z>.5&&endSlide.x-startSlide.x>.2);
const startReverse=last;for(let i=0;i<45;i++){const a=P.step(['a'],0).p,C=audit(P,a);bodyBad+=Number(C.penetration>1e-6);slideMaxStep=Math.max(slideMaxStep,Math.hypot(a.x-last.x,a.z-last.z));last=a}
assert(startReverse.x-last.x>.5&&bodyBad===0&&slideMaxStep<.14);
const site=P.pcSite(0,0,0),c=P.pcCollider(site),high=P.pcFirstHit(7,0,12,0,P.surface(7,0)+.35);
assert(high&&high.t>0&&high.t<.4&&high.site.i===0);const hX=7+5*high.t,highClear=signedDistance(c.foot,hX,0)-P.PC_R;assert(Math.abs(highClear)<1e-6);
const top=c.topY-P.PC_LO+.00001,landing=P.pcVertical(8.95,0,top+.4,top-.4,-5);assert(landing&&landing.ground&&Math.abs(landing.y-top)<1e-10);
const under=P.pcBottomUnderDisk(c,8.95,0,P.PC_R),ceiling=under-P.PC_HI-.00001,ceil=P.pcVertical(8.95,0,ceiling-.4,ceiling+.4,5);assert(ceil&&!ceil.ground&&Math.abs(ceil.y-ceiling)<1e-10);
assert(c.maxY>c.minY);
const regions=P.pcRegions(c,c.minY-1,(c.minY+c.maxY)/2),whole=P.pcRegions(c,c.minY-1,c.maxY+1),below=P.pcRegions(c,c.minY-2,c.minY-.01);
const area=Q=>Math.abs(Q.reduce((s,a,i)=>s+a[0]*Q[(i+1)%Q.length][1]-a[1]*Q[(i+1)%Q.length][0],0))/2,subArea=regions.reduce((s,Q)=>s+area(Q),0),fullArea=area(c.foot);
assert(regions.length>0&&subArea>0&&subArea<fullArea&&whole.length===1&&below.length===0);
let maxTOI=0,oracleHits=0,oracleMisses=0;const R=P.PC_R;
for(let i=0;i<96;i++){
 const ang=i*Math.PI*2/96,ux=Math.cos(ang),uz=Math.sin(ang),nx=-uz,nz=ux,offset=(i%3===0?.9:i%3===1?.1:.45);
 const x=c.x-2*ux+offset*nx,z=c.z-2*uz+offset*nz,dx=4*ux,dz=4*uz,h=P.pcSweepPoly(c.foot,x,z,dx,dz,R);
 let first=null;for(let k=0;k<=4096;k++){const t=k/4096;if(signedDistance(c.foot,x+dx*t,z+dz*t)<=R){first=t;break}}
 if(first===null){assert.equal(h,null);oracleMisses++;continue}
 let l=Math.max(0,first-1/4096),r=first;for(let j=0;j<45;j++){const m=(l+r)/2;if(signedDistance(c.foot,x+dx*m,z+dz*m)<=R)r=m;else l=m}
 assert(h);maxTOI=Math.max(maxTOI,Math.abs(h.t-r));assert(Math.abs(h.t-r)<1e-6);oracleHits++;
}
assert(oracleHits>0&&oracleMisses>0);
let stressFrames=0,stressPen=0,stressWorst=0,stressMaxCache=0,stressMaxSiteCache=0,rand=123456789;
const random=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296};
for(let seed=0;seed<12;seed++){
 const F=make(candidate,true);let K=[],yaw=0;for(let frame=0;frame<600;frame++){
  if(frame%37===0){yaw=random()*Math.PI*2;K=[['w'],['d'],['s'],['a'],['w','d'],['s','a'],[]][Math.floor(random()*7)]}
  const p=F.step(K,yaw,1/60,frame%71===0).p,A=audit(F,p);stressFrames++;stressWorst=Math.max(stressWorst,A.penetration);stressPen+=Number(A.penetration>1e-6);stressMaxCache=Math.max(stressMaxCache,F.pcCache.size);stressMaxSiteCache=Math.max(stressMaxSiteCache,F.pcSiteCache.size);
 }
}
console.error('stress',stressFrames,stressPen,stressWorst,stressMaxCache,stressMaxSiteCache);
assert(stressPen===0&&stressMaxCache<=96&&stressMaxSiteCache<=16);
const r={status:'PASS_CPU_SOURCE_CONTACT_CANDIDATE',source:B.sourceSHA256,candidate:B.candidateSHA256,off:B.qaOffSHA256,ordinaryExactFrames:ordinary,actualApproach128:{oldCenterInside:oldInside,oldBodyOverlapFrames:oldBody,oldMaxConservativePenetration:oldWorst,newCenterInside:newInside,newBodyOverlapFrames:newBody,newMaxConservativePenetration:newWorst,minClearanceMeters:minClear},sustained45:{maxDriftMeters:sustainMax},slide45:{horizontalProgressMeters:endSlide.x-startSlide.x,sideProgressMeters:endSlide.z-startSlide.z},reverse45:{progressMeters:startReverse.x-last.x},allContactMotionFrames:128+45*3,slideReverseMaxStepMeters:slideMaxStep,additionalPenetrationFrames:bodyBad,highSpeedSweep:{spanMeters:5,toi:high.t,contactClearanceError:highClear,activeBeforeCellBoundary:true},actualTopAndUnderside:{topHeightError:landing.y-top,undersideHeightError:ceil.y-ceiling,realPiecewiseBaseMin:under},groundConformedRegion:{fullArea,subArea,belowMinEmpty:true},sourcePolygonOracle:{rays:96,hit:oracleHits,miss:oracleMisses,maxTOIError:maxTOI},actualBodyEnvelope:{vertexChecks:bodyVertexChecks,maxRadial,minY,maxY},stress:{frames:stressFrames,penetrationFrames:stressPen,worst:stressWorst,maxColliderCache:stressMaxCache,maxSiteCache:stressMaxSiteCache},cachePeakBound:96,siteCacheBound:16,bodyEnvelope:{radius:bodyR,low:bodyLo,high:bodyHi,skin:.001},limits:'Conservative cylinder encloses actual animated orb, swept exact rendered hex and clipped real base. Native and wider world not yet claimed.'};
console.log(JSON.stringify(r,null,2));
