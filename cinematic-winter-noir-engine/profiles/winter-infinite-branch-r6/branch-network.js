// Source-compatible graph layer: a true two-cell bypass loop merges back to the same main path.
// Existing donor assets and all their pads remain exact. A failed candidate has no branch.
function createWinterBranchNetwork(base,oldTerrain,asset){
 const LENGTH=base.LEN,HALF=.95,BLEND=1.75,CLEAR=2.10,MAXBLOCKS=6,MAXGRADE=.19,cache=new Map();
 const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
 function block(c){c=BigInt(c);return c<1n?null:1n+((c-1n)/2n)*2n;}
 function point(start,d){return base.canonical(start,d);}
 function center(start,d){const p=point(start,d);return base.profile(p.c,p.o).center;}
 function off(q,d){if(d<=q.a||d>=q.b)return 0;return q.side*q.amp*Math.sin(Math.PI*(d-q.a)/(q.b-q.a))**2;}
 function position(q,d){return center(q.start,d)+off(q,d);}
 function solids(start){let out=[];for(let n=0;n<2;n++)for(const p of asset.layout(start+BigInt(n)))out.push({id:p.id,min:[p.solid.min[0],p.solid.min[2]+n*LENGTH],max:[p.solid.max[0],p.solid.max[2]+n*LENGTH]});return out;}
 function clear(q,ss){let sep=0;for(let d=q.a;d<=q.b+1e-8;d+=.125){let x=position(q,Math.min(d,q.b));if(x-CLEAR<base.xs[0]+.1||x+CLEAR>base.xs.at(-1)-.1)return false;
  for(const s of ss)if(d+CLEAR>s.min[1]&&d-CLEAR<s.max[1]&&x+CLEAR>s.min[0]&&x-CLEAR<s.max[0])return false;
  if(Math.abs(off(q,d))>=4.15)sep+=.125;}
  if(sep<6.5)return false;q.separation=sep;return true;
 }
 function shape(q,c,o,x,y){const d=Number(c-q.start)*LENGTH+o;if(d<=q.a||d>=q.b)return y;const main=center(q.start,d),cx=position(q,d),dis=Math.abs(x-cx),protect=smooth(2.8,3.16,Math.abs(x-main));if(dis>=BLEND||protect<=0)return y;
  const a=oldTerrain.height(c,o,main)+.011*(1-Math.min(1,dis/HALF)**2),w=(1-smooth(HALF,BLEND,dis))*protect;
  return mix(y,a,w);}
 function sample(q,d,x){const a=point(q.start,d),r=Math.min(base.ROWS-1,Math.floor(a.o/base.STEP)),u=(a.o-r*base.STEP)/base.STEP;let k=Math.max(0,Math.min(base.cols-2,Math.floor((x-base.xs[0])/base.DX)));
  while(k+1<base.cols-1&&x>base.xs[k+1])k++;while(k>0&&x<base.xs[k])k--;
  let v=Math.max(0,Math.min(1,(x-base.xs[k])/(base.xs[k+1]-base.xs[k])));
  function vertex(z,i){let p=base.canonical(a.c,z),xx=base.xs[i],yy=oldTerrain.height(p.c,p.o,xx);return Math.fround(shape(q,p.c,p.o,xx,yy));}
  const y0=vertex(r*base.STEP,k),y1=vertex(r*base.STEP,k+1),z0=vertex(r+1===base.ROWS?LENGTH:(r+1)*base.STEP,k),z1=vertex(r+1===base.ROWS?LENGTH:(r+1)*base.STEP,k+1);
  return u<=v?y0+(y1-y0)*v+(z1-y1)*u:y0+(z1-z0)*v+(z0-y0)*u;
 }
 function grade(q,step=.175){let max=0,minY=Infinity,maxY=-Infinity;
  for(let lane of [-.35,0,.35]){let last=null;for(let i=0;i<=Math.ceil((q.b-q.a)/step);i++){const d=Math.min(q.b,q.a+i*step),x=position(q,d)+lane,y=sample(q,d,x);if(last){let dist=Math.hypot(x-last[0],d-last[1]);if(dist>1e-8)max=Math.max(max,Math.abs(y-last[2])/dist);}last=[x,d,y];minY=Math.min(minY,y);maxY=Math.max(maxY,y);if(!Number.isFinite(y)||max>MAXGRADE){return null;}}}
  return {maxGrade:max,minY,maxY};
 }
 function generate(start){const ss=solids(start),safe=[],rand=k=>base.hash(start,k);let count=0;
  for(const a of [1.5,3,5,7,9])for(const b of [54.5,53,51,49,47]){
   if(b-a<35)continue;for(const side of [-1,1])for(const amp of [4.5,5.1,5.7]){const q={id:-(start+1n)+'-branch-'+(side<0?'L':'R'),start,a,b,side,amp};count++;if(clear(q,ss)){q.score=(b-a)+2*q.separation+rand(900+count)*2;safe.push(q);}}
  }
  safe.sort((a,b)=>b.score-a.score);
  for(const q of safe.slice(0,14)){const g=grade(q);if(g)return {...q,...g,guards:{clearRadius:CLEAR,gradeLimit:MAXGRADE,existingAssetCount:ss.length,choices:safe.length}};}
  return null;
 }
 function layout(c){const start=block(c);if(start===null)return null;const key=String(start);if(cache.has(key)){let q=cache.get(key);cache.delete(key);cache.set(key,q);return q;}if(cache.size>=MAXBLOCKS)cache.delete(cache.keys().next().value);const q=generate(start);cache.set(key,q);return q;}
 function adjust(c,o,x,y){const q=layout(c);return q?shape(q,c,o,x,y):y;}
 function material(c,o,x,main){const q=layout(c);if(!q)return x-main;const d=Number(c-q.start)*LENGTH+o;if(d<=q.a||d>=q.b)return x-main;const a=x-main,b=(x-position(q,d))*3.2/HALF;return Math.abs(b)<Math.abs(a)?b:a;}
 function choose(p,side,dir){if(p.branch||Math.abs(p.lane)>.40)return false;const q=layout(p.c);if(!q||side!==q.side)return false;const d=Number(p.c-q.start)*LENGTH+p.o,from=dir>=0?'a':'b',at=from==='a'?d>=q.a-1.8&&d<=q.a+.00001:d>=q.b-.00001&&d<=q.b+1.8;if(!at)return false;
  p.branch={id:q.id,start:q.start,from,entered:false};return true;}
 function active(p){if(!p.branch)return null;const q=layout(p.c);return q&&q.start===p.branch.start&&q.id===p.branch.id?q:null;}
 function update(p){if(!p.branch)return;const q=active(p);if(!q){p.branch=null;return;}const d=Number(p.c-q.start)*LENGTH+p.o,inside=d>=q.a&&d<=q.b;if(inside)p.branch.entered=true;else if(p.branch.entered||p.branch.from==='a'&&(d<q.a-1.8||d>q.b)||p.branch.from==='b'&&(d>q.b+1.8||d<q.a))p.branch=null;}
 function move(core,p,delta,side=0){if(!p.branch&&Math.abs(side)>1e-7)choose(p,Math.sign(side),Math.sign(delta)||1);
  core.moveTraveller(p,delta,side);if(p.branch)p.lane=Math.max(-.42,Math.min(.42,p.lane));update(p);return p;}
 function camera(core,p){let q=active(p),x=base.profile(p.c,p.o).center+p.lane,ang=0;if(q){const d=Number(p.c-q.start)*LENGTH+p.o;x=position(q,d)+p.lane;
   if(d>q.a&&d<q.b)ang=Math.atan2(position(q,d+.08)-position(q,d-.08),.16);}
  return {e:[x,core.contact(p.c,p.o,x)+1.68,-p.o],angle:ang,branch:q?.id??null};}
 function describe(c){const q=layout(c);return q?{...q,start:q.start.toString(),aCell:point(q.start,q.a).c.toString(),aOffset:point(q.start,q.a).o,bCell:point(q.start,q.b).c.toString(),bOffset:point(q.start,q.b).o}:null;}
 return {layout,adjust,material,choose,move,camera,describe,clear,solids,sample,off,position,cache,MAXBLOCKS,MAXGRADE,HALF,BLEND,CLEAR};
}
if(typeof module!=='undefined')module.exports={createWinterBranchNetwork};
