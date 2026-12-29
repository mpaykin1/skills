const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const base=fs.readFileSync(process.argv[2],'utf8'),candidate=base;assert.equal(sha(base),'1388bfe15fecaab0814006ee9cd3cbb11b8f556563fa8189a27161623c447cce');
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
const defs=slice(base,'const V3=Float32Array','function shader('),tris=slice(base,'function vertex(','function makeBuffer('),ground=slice(base,'// Contact bottom follows','let ruinGroundCell='),contactCode=slice(candidate,'// Conservative source orb envelope','function safeCheckpoint(');
const init="let p={x:0,z:0,y:(surface(0,0)??0)+.35,vy:0,vx:0,vz:0,ground:true},lastSafe={x:0,z:0},active=true,keys=new Set(),touch={mx:0,my:0},yaw=.7,jumpQueued=false,dead=false,won=false,t=0,fadeTimer=0,winTimer=0;"+
"const shards={children:Array.from({length:6},()=>({className:''}))},$=()=>({style:{}}),saveProgress=()=>{},updateText=()=>{},setTimeout=()=>0,clearTimeout=()=>{},openMenu=()=>{},syncPlay=()=>{},vp={win(){}};"+
"function releaseInput(){keys.clear();touch.mx=touch.my=0;jumpQueued=false;p.vx=p.vz=0}";
const expose="return {step:(K,Y=.7,dt=1/60,jump=false)=>{keys=new Set(K);yaw=Y;jumpQueued=jump;t+=dt;move(dt);return {p:{...p},collected:targets.filter(q=>q.done).length,lastSafe:{...lastSafe},won}},height,surface,hash,model,pcSite,pcCollider,pcClosest,pcSweepPoly,pcFirstHit,pcVertical,pcRegions,pcBottomUnderDisk,PC_R,PC_LO,PC_HI,pcCache,pcSiteCache,targets};";
const make=(src,use)=>new Function(defs+';const STEP=1.5,gl=true;'+tris+(src.includes('const PILLAR_BEVEL_H=')?slice(src,'// Actual radial/axial inset slope','const ruinMesh='):'')+slice(src,'// Contact bottom follows','let ruinGroundCell=')+contactCode.replace('PILLAR_COLLISION=true','PILLAR_COLLISION='+use)+slice(src,'function safeCheckpoint(','const shards=$')+init+slice(src,'function move(dt)','function draw(mesh,world)')+expose)();

function hash(x,z,s){let a=(Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(s,1442695041))>>>0;a=Math.imul(a^(a>>>13),1274126177)>>>0;return (a^(a>>>16))>>>0}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),norm=a=>a.map(v=>v/len(a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let best=[];
const paths=[['w'],['d'],['s'],['a'],['w','d'],['w','a'],['s','d'],['s','a']];
for(const K of paths)for(let frames=20;frames<=280;frames+=20){
 const F=make(base,true);let state;for(let i=0;i<frames;i++)state=F.step(K,.7);for(let i=0;i<100;i++)state=F.step([],.7);
 const p=state.p,cx=Math.floor(p.x/9),cz=Math.floor(p.z/9),target=[p.x,p.y+1.5,p.z];
 let candidates=[];
 for(let i=0;i<24;i++){
  const q=F.pcSite(cx,cz,i);if(!q)continue;const M=F.model(q.x,q.g,q.z,q.s,q.i),ax=Math.floor(M[12]*4+.5),az=Math.floor(M[14]*4+.5),slot=hash(ax,az,181),primary=Math.floor(slot/5)%3*2;
  if(slot%5===0)continue;
  const active=[primary,...(slot%11===0?[(primary+2)%6]:[])];
  for(const side of active){
   const a=(side+.5)*Math.PI/3,R=.35*Math.cos(Math.PI/6),px=R*Math.cos(a),pz=R*Math.sin(a),world=[M[0]*px+M[8]*pz+M[12],M[5]*1.61+M[13],M[2]*px+M[10]*pz+M[14]],n=norm([M[0]*Math.cos(a)+M[8]*Math.sin(a),0,M[2]*Math.cos(a)+M[10]*Math.sin(a)]);
   candidates.push({world,n,side,i,code:hash(ax,az,193)%100})
  }
 }
 for(let yaw=-Math.PI;yaw<=Math.PI;yaw+=.06)for(let pitch of [.12,.18,.28,.37]){
  const eye=[p.x+Math.sin(yaw)*Math.cos(pitch)*11,p.y+1.5+Math.sin(pitch)*11,p.z+Math.cos(yaw)*Math.cos(pitch)*11],D=norm(sub(target,eye)),R=norm(cross(D,[0,1,0])),U=cross(R,D);
  for(const m of candidates){const v=sub(m.world,eye),d=len(v),z=dot(v,D);if(d<1.5||d>9||z<1||dot(norm(sub(eye,m.world)),m.n)<.27)continue;
   let sx=dot(v,R)/(z*Math.tan(Math.PI/6)),sy=dot(v,U)/(z*Math.tan(Math.PI/6));if(Math.abs(sx)>.50||Math.abs(sy)>.72)continue;
   let ok=true;for(let j=1;j<12;j++){let t=j/12,q=eye.map((a,i)=>a+(m.world[i]-a)*t),g=F.surface(q[0],q[2]);if(g!==null&&q[1]<g+.05){ok=false;break}}
   if(!ok)continue;
   const score=d+Math.abs(sx)*.6+Math.abs(sy)*.4;best.push({score,d,K,frames,yaw,pitch,code:m.code,side:m.side,i:m.i});
  }
 }
}
best.sort((a,b)=>a.score-b.score);console.log(JSON.stringify(best.slice(0,12),null,2));
