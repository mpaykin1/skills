// R7 source-compatible lateral service loops with real signed x,z tile topology.
// No original R6 branch/asset/material is moved. A blocked candidate falls back to exact R6.
function createWinterLateralNetwork(base,oldTerrain,asset,branch,oldMaterial,{firstLateralChunk=7n}={}){
 const LEN=base.LEN,N=6,SPAN=N*LEN,START=BigInt(firstLateralChunk),TILE=14,COLS=51,CLEAR=2.6,HALF=.95,BLEND=1.75,MAXGRADE=.19,MAXPLAN=4;
 if(LEN!==28||START<1n||base.xs.length<2)throw Error('unsupported lateral terrain profile');
 const LEFT=base.xs[0],RIGHT=base.xs.at(-1),plans=new Map(),smod=(a,b)=>((a%b)+b)%b;
 const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
 const block=c=>{c=BigInt(c);return c<START?null:START+((c-START)/BigInt(N))*BigInt(N)};
 const local=(q,c,o)=>Number(c-q.start)*LEN+o;
 const at=(start,d)=>base.canonical(start,d);
 const main=(start,d)=>{let p=at(start,d);return base.profile(p.c,p.o).center;};
 function pos(q,d){const m=main(q.start,d);if(d<=q.a||d>=q.b)return m;
  if(d<q.a+q.len)return mix(m,q.target,sm((d-q.a)/q.len));
  if(d>q.b-q.len2)return mix(q.target,m,sm((d-(q.b-q.len2))/q.len2));
  // Mild continuous lateral meandering on the plateau, zero at both joins.
  const u=(d-q.a-q.len)/(q.b-q.len2-q.a-q.len);
  return q.target+q.side*q.wave*Math.sin(Math.PI*u)**2*Math.sin(u*2*Math.PI+q.phase);
 }
 function derivative(q,d){return (pos(q,d+.075)-pos(q,d-.075))/.15;}
 function station(q,x,d){ // approximate nearest Euclidean station; solve orthogonal projection by a bounded Newton step.
  let s=Math.max(q.a,Math.min(q.b,d));for(let i=0;i<3;i++){let a=pos(q,s),v=derivative(q,s),s2=Math.max(q.a,Math.min(q.b,s+(d-s+(x-a)*v)/(1+v*v)));if(Math.abs(s2-s)<.01){s=s2;break;}s=s2;}
  const ax=pos(q,s);return {s,dist:Math.hypot(x-ax,d-s),signed:(x-ax)<0?-1:1};
 }
 function oldRoadGuard(c,o,x){const m=base.profile(c,o).center;if(Math.abs(x-m)<=2.8)return 0;
  const b=branch.layout(c);if(b){let d=local(b,c,o);if(d>b.a&&d<b.b&&Math.abs(branch.off(b,d))>.10){const bx=branch.position(b,d);if(Math.abs(x-bx)<=2.05)return 0;}}
  return sm((Math.abs(x-m)-2.8)/.45);
 }
 function tileX(x){if(x>=LEFT-1e-5&&x<=RIGHT+1e-5)return 0n;return x<LEFT?-BigInt(Math.floor((LEFT-x)/TILE)+1):BigInt(Math.floor((x-RIGHT)/TILE)+1);}
 function extent(tx){tx=BigInt(tx);if(tx===0n)return [LEFT,RIGHT];let i=Number(tx);return i>0?[RIGHT+(i-1)*TILE,RIGHT+i*TILE]:[LEFT+i*TILE,LEFT+(i+1)*TILE];}
 function tileKey(c,tx){return BigInt(tx)+':'+(-BigInt(c)-1n);}
 function sideNatural(c,o,x,y){const tx=tileX(x);if(tx===0n)return y;const [lo,hi]=extent(tx),u=sm((x-lo)/(hi-lo)),v=sm(o/LEN);
  // signed 2D lattice; seam shares exactly the same lattice value. No absolute floating conversion of c.
  const ix=tx>0n?tx-1n:tx,hash=(i,j)=>base.hash(j+i*0x632be59bd9b4e019n,1699);
  const val=mix(mix(hash(ix,c),hash(ix+1n,c),u),mix(hash(ix,c+1n),hash(ix+1n,c+1n),u),v);
  const dist=tx>0n?x-RIGHT:LEFT-x;return y+sm((dist-1)/4)*(1.35*(val-.5)+.18*Math.sin(x*.22+val*3));
 }
 function targetHeight(q,s){const p=at(q.start,s),m=base.profile(p.c,p.o).center,rad=Math.abs(pos(q,s)-m);
  return oldTerrain.height(p.c,p.o,m)+q.rise*sm(rad/Math.abs(q.target))+.011;}
 function shape(q,c,o,x,y){if(!q)return y;const d=local(q,c,o);if(d<q.a-BLEND||d>q.b+BLEND)return y;
  // Fast reject before the nearest-point loop.
  if(Math.abs(x-pos(q,Math.max(q.a,Math.min(q.b,d))))>BLEND*4.5)return y;
  const st=station(q,x,d);if(st.dist>=BLEND)return y;
  const g=tileX(x)===0n?oldRoadGuard(c,o,x):1;if(g<=0)return y;
  const w=(1-sm((st.dist-HALF)/(BLEND-HALF)))*g;let mid=targetHeight(q,st.s);
  return mix(y,mid+.013*(1-Math.min(1,st.dist/HALF)**2),w);
 }
 function height(q,c,o,x){let y=oldTerrain.height(c,o,x);if(tileX(x)!==0n)y=sideNatural(c,o,x,y);return shape(q,c,o,x,y);}
 function materialFor(q,c,o,x,m){const a=oldMaterial(c,o,x,m);if(!q)return a;const d=local(q,c,o);
  if(d<q.a-BLEND||d>q.b+BLEND||Math.abs(x-pos(q,Math.max(q.a,Math.min(q.b,d))))>BLEND*4.5)return a;
  if(tileX(x)===0n&&!oldRoadGuard(c,o,x))return a;const st=station(q,x,d);if(st.dist>=BLEND)return a;const b=st.signed*st.dist*3.2/HALF;
  return Math.abs(b)<Math.abs(a)?b:a;
 }
 function sample(q,c,o,x){
  let p=base.canonical(c,o),r=Math.min(base.ROWS-1,Math.floor(p.o/base.STEP)),u=(p.o-r*base.STEP)/base.STEP,tx=tileX(x),xx,step;
  if(tx===0n){xx=base.xs;step=base.DX;}else{const [lo,hi]=extent(tx);xx=Array.from({length:COLS},(_,i)=>i===COLS-1?hi:lo+i*TILE/(COLS-1));step=TILE/(COLS-1);}
  let j=Math.max(0,Math.min(xx.length-2,Math.floor((x-xx[0])/step)));while(j+1<xx.length-1&&x>xx[j+1])j++;while(j>0&&x<xx[j])j--;
  let v=Math.max(0,Math.min(1,(x-xx[j])/(xx[j+1]-xx[j])));
  const h=(k,z)=>{let a=base.canonical(p.c,z);return Math.fround(height(q,a.c,a.o,xx[k]));};
  const a=h(j,r*base.STEP),b=h(j+1,r*base.STEP),d=h(j,(r+1)*base.STEP),e=h(j+1,(r+1)*base.STEP);
  return u<=v?a+(b-a)*v+(e-b)*u:a+(e-d)*v+(d-a)*u;
 }
 function solids(start){let out=[];for(let i=-1;i<=N;i++)for(const p of asset.layout(start+BigInt(i)))out.push({id:p.id,lo:[p.solid.min[0],p.solid.min[2]+i*LEN],hi:[p.solid.max[0],p.solid.max[2]+i*LEN]});return out;}
 function preflight(start){let ss=solids(start),P=[];for(let i=0;i<=SPAN*4;i++){let d=i/4,q=at(start,d),m=base.profile(q.c,q.o).center,b=branch.layout(q.c),off=b?branch.off(b,local(b,q.c,q.o)):0;P.push({d,main:m,oldBranch:m+off,off});}
  const clear=(x,d,p)=>{if(Math.abs(x-p.main)>2.35&&Math.abs(p.off)>1.25&&Math.abs(x-p.oldBranch)<3.3)return false;
   for(let s of ss){let dx=Math.max(s.lo[0]-x,x-s.hi[0],0),dz=Math.max(s.lo[1]-d,d-s.hi[1],0);if(dx*dx+dz*dz<CLEAR*CLEAR)return false;}return true;};
  let choices=[];for(let side of [-1,1]){let target=side>0?RIGHT+21:LEFT-21,aGood=[],bGood=[];
   for(let a=1.5;a<50;a+=1.5)for(let len of [16,20,24,28,32,36,40]){let ok=true;for(let j=Math.ceil(a*4);j<=Math.floor((a+len)*4);j++){let p=P[j],x=mix(p.main,target,sm((p.d-a)/len));if(!clear(x,p.d,p)){ok=false;break;}}if(ok)aGood.push({a,len});}
   for(let b=SPAN-1.5;b>SPAN-50;b-=1.5)for(let len of [16,20,24,28,32,36,40]){let ok=true;for(let j=Math.ceil((b-len)*4);j<=Math.floor(b*4);j++){let p=P[j],x=mix(target,p.main,sm((p.d-(b-len))/len));if(!clear(x,p.d,p)){ok=false;break;}}if(ok)bGood.push({b,len2:len});}
   for(let a of aGood)for(let b of bGood)if(b.b-b.len2-a.a-a.len>20){const salt=4000+Math.round(a.a*7)+Math.round(b.b*3)+a.len*17+b.len2*31+side*8,score=(a.len+b.len2)*1.4+(b.b-a.a)+base.hash(start,salt)*3;choices.push({id:(-start-1n)+'-lateral-'+(side<0?'L':'R'),start,side,target,...a,...b,score,wave:.4+.45*base.hash(start,salt+1),phase:base.hash(start,salt+2)*Math.PI*2,rise:2.1+1.2*base.hash(start,salt+3)});}}
  return {choices:choices.sort((a,b)=>b.score-a.score),ss,P,clear};
 }
 function grade(q,step=.25){let max=0,minY=Infinity,maxY=-Infinity,far=0,len=0;for(let lane of [-.35,0,.35]){let last=null;for(let i=0;i<=Math.ceil((q.b-q.a)/step);i++){let d=Math.min(q.b,q.a+i*step),p=at(q.start,d),x=pos(q,d)+lane*Math.hypot(1,derivative(q,d)),y=sample(q,p.c,p.o,x);if(last){let ds=Math.hypot(x-last[0],d-last[1]);if(ds>1e-9){max=Math.max(max,Math.abs(y-last[2])/ds);if(lane===0)len+=ds;}}last=[x,d,y];minY=Math.min(minY,y);maxY=Math.max(maxY,y);far=Math.max(far,q.side>0?x-RIGHT:LEFT-x);if(!Number.isFinite(y)||max>MAXGRADE)return null;}}
  if(far<TILE)return null;return {maxGrade:max,minY,maxY,far,arcLength:len};
 }
 function generate(start){const q=preflight(start);for(const a of q.choices.slice(0,24)){let fine=true;for(let d=a.a;d<=a.b+1e-9;d+=.125){let p=at(a.start,Math.min(d,a.b)),m=base.profile(p.c,p.o).center,br=branch.layout(p.c),off=br?branch.off(br,local(br,p.c,p.o)):0;if(!q.clear(pos(a,d),d,{main:m,oldBranch:m+off,off})){fine=false;break;}}if(!fine)continue;const g=grade(a,.125);if(g)return {...a,...g,guards:{clearRadius:CLEAR,gradeLimit:MAXGRADE,sourceSolidCount:q.ss.length,choices:q.choices.length}};}return null;}
 function layout(c){let start=block(c);if(start===null)return null;let k=String(start);if(plans.has(k)){let q=plans.get(k);plans.delete(k);plans.set(k,q);return q;}if(plans.size>=MAXPLAN)plans.delete(plans.keys().next().value);let q=generate(start);plans.set(k,q);return q;}
 function adjust(c,o,x,y){return shape(layout(c),c,o,x,y);}
 function roadCoord(c,o,x,m){return materialFor(layout(c),c,o,x,m);}
 function sideHeight(c,o,x){let p=base.canonical(c,o);return height(layout(p.c),p.c,p.o,x);}
 function choose(p,side,dir){if(p.lateral||p.branch||Math.abs(p.lane)>.4)return false;const q=layout(p.c);if(!q||side!==q.side)return false;let d=local(q,p.c,p.o),from=dir>=0?'a':'b',yes=from==='a'?d>=q.a-1.8&&d<=q.a+.00001:d>=q.b-.00001&&d<=q.b+1.8;if(!yes)return false;p.lateral={id:q.id,start:q.start,from,entered:false};return true;}
 function active(p){if(!p.lateral)return null;const q=layout(p.c);return q&&q.start===p.lateral.start&&q.id===p.lateral.id?q:null;}
 function update(p){if(!p.lateral)return;const q=active(p);if(!q){p.lateral=null;return;}let d=local(q,p.c,p.o),inside=d>=q.a&&d<=q.b;if(inside)p.lateral.entered=true;else if(p.lateral.entered||p.lateral.from==='a'&&(d<q.a-1.8||d>q.b)||p.lateral.from==='b'&&(d>q.b+1.8||d<q.a))p.lateral=null;}
 function move(core,p,delta,side=0){if(!p.lateral&&Math.abs(side)>1e-7)choose(p,Math.sign(side),Math.sign(delta)||1);
  const q=active(p);if(!q)return branch.move(core,p,delta,side);
  let d=local(q,p.c,p.o),sign=Math.sign(delta),left=Math.abs(delta);while(left>1e-9){const s=Math.min(.16,left);d+=sign*s/Math.hypot(1,derivative(q,d));left-=s;}let a=at(q.start,d);p.c=a.c;p.o=a.o;p.lane=Math.max(-.35,Math.min(.35,p.lane+side));update(p);return p;}
 function camera(core,sideCore,p){const q=active(p);if(!q){let z=branch.camera(core,p);return {...z,tx:0n,lateral:null};}
  const d=local(q,p.c,p.o),s=derivative(q,d),x=pos(q,d)+p.lane*Math.hypot(1,s),tx=tileX(x),y=tx===0n?core.contact(p.c,p.o,x):sideCore.contact(p.c,p.o,tx,x);
  return {e:[x,y+1.68,-p.o],angle:Math.atan(s),branch:null,tx,lateral:q.id};}
 function describe(c){const q=layout(c);return q?{...q,start:String(q.start)}:null;}
 return {layout,generate,preflight,grade,adjust,roadCoord,sideHeight,height,shape,sample,pos,derivative,station,tileX,tileKey,extent,choose,move,camera,active,describe,plans,MAXPLAN,MAXGRADE,HALF,BLEND,CLEAR,TILE,COLS,LEFT,RIGHT,START,SPAN};
}
if(typeof module!=='undefined')module.exports={createWinterLateralNetwork};
