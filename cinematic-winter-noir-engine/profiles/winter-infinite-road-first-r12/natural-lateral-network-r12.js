// R9 separate alternative: choose a road from actual Winter natural terrain, jointly fit its elevation
// and broad shoulders, and reject candidates that need the old steep trench. R7b remains protected.
function createWinterLateralNetwork(base,oldTerrain,asset,branch,oldMaterial,{firstLateralChunk=7n,asyncResolver=null,domain=null}={}){
 if(base.LEN!==28||BigInt(firstLateralChunk)<1n||!Array.isArray(base.xs)||base.xs.length<3||typeof oldMaterial!=='function')throw Error('invalid source profile/gate');
 const LEN=base.LEN,N=6,SPAN=N*LEN,START=BigInt(firstLateralChunk),TILE=14,COLS=51,CLEAR=2.6,HALF=1.35,BLEND=5.6,MAT=1.75,MAXGRADE=.19,DESIGN=.145,MAXPLAN=4,PROFILE_STEP=.5;
 const CUT_MEAN=.80,CUT_P95=1.80,CUT_MAX=3.40,LEFT=base.xs[0],RIGHT=base.xs.at(-1),plans=asyncResolver?.plans||new Map();
 const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const block=c=>{c=BigInt(c);return c<START?null:START+((c-START)/BigInt(N))*BigInt(N)},local=(q,c,o)=>Number(c-q.start)*LEN+o,at=(start,d)=>base.canonical(start,d);
 const main=(start,d)=>{let p=at(start,d);return base.profile(p.c,p.o).center;};
 function pos(q,d){const m=main(q.start,d);if(d<=q.a||d>=q.b)return m;
  if(d<q.a+q.len)return mix(m,q.target,sm((d-q.a)/q.len));
  if(d>q.b-q.len2)return mix(q.target,m,sm((d-(q.b-q.len2))/q.len2));let u=(d-q.a-q.len)/(q.b-q.len2-q.a-q.len);
  return q.target+q.side*q.wave*Math.sin(Math.PI*u)**2*Math.sin(u*2*Math.PI+q.phase);
 }
 function derivative(q,d){return (pos(q,d+.075)-pos(q,d-.075))/.15;}
 function tileX(x){if(x>=LEFT-1e-5&&x<=RIGHT+1e-5)return 0n;return x<LEFT?-BigInt(Math.floor((LEFT-x)/TILE)+1):BigInt(Math.floor((x-RIGHT)/TILE)+1);}
 function extent(tx){tx=BigInt(tx);if(tx===0n)return [LEFT,RIGHT];let i=Number(tx);return i>0?[RIGHT+(i-1)*TILE,RIGHT+i*TILE]:[LEFT+i*TILE,LEFT+(i+1)*TILE];}
 function tileKey(c,tx){return BigInt(tx)+':'+(-BigInt(c)-1n);}
 function sideNatural(c,o,x,y){const tx=tileX(x);if(!tx)return y;const [lo,hi]=extent(tx),u=sm((x-lo)/(hi-lo)),v=sm(o/LEN),ix=tx>0n?tx-1n:tx,hash=(i,j)=>base.hash(j+i*0x632be59bd9b4e019n,1699),val=mix(mix(hash(ix,c),hash(ix+1n,c),u),mix(hash(ix,c+1n),hash(ix+1n,c+1n),u),v),dist=tx>0n?x-RIGHT:LEFT-x;
  return y+sm((dist-1)/4)*(1.35*(val-.5)+.18*Math.sin(x*.22+val*3));}
 function raw(c,o,x){let y=oldTerrain.height(c,o,x);return tileX(x)===0n?y:sideNatural(c,o,x,y);}
 function stats(a){a=[...a].sort((a,b)=>a-b);return {n:a.length,mean:a.reduce((n,x)=>n+x,0)/a.length,p95:a[Math.floor((a.length-1)*.95)],max:a.at(-1)};}
 // Fit the source natural field, not a fixed relative rise. Pure arc-length bounded projection.
 function vertical(q){const n=Math.ceil((q.b-q.a)/PROFILE_STEP)+1,D=new Float64Array(n),X=new Float64Array(n),A=new Float64Array(n),Y=new Float64Array(n),H=new Float64Array(n),W=new Float64Array(n);
  for(let i=0;i<n;i++){let d=Math.min(q.b,q.a+i*PROFILE_STEP),p=at(q.start,d),x=pos(q,d),dx=Math.hypot(1,derivative(q,d));D[i]=d;X[i]=x;if(i)A[i]=A[i-1]+Math.hypot(D[i]-D[i-1],X[i]-X[i-1]);Y[i]=.6*raw(p.c,p.o,x)+.2*raw(p.c,p.o,x-.4*dx)+.2*raw(p.c,p.o,x+.4*dx);}
  let first=0,last=n-1;while(first+1<n-2&&Math.abs(X[first+1]-main(q.start,D[first+1]))<4.6)first++;
  while(last-1>first+1&&Math.abs(X[last-1]-main(q.start,D[last-1]))<4.6)last--;
  for(let i=0;i<n;i++){if(i<=first||i>=last){let p=at(q.start,D[i]),m=main(q.start,D[i]),r=Math.abs(X[i]-m);
   // Source road-height anchor through only the unprotected outer bank: the lane itself remains exact.
   H[i]=oldTerrain.height(p.c,p.o,m)+.04*sm(r/4.6);continue;}let s=0,w=0;for(let j=Math.max(first,i-10);j<=Math.min(last,i+10);j++){let a=Math.max(0,1-Math.abs(A[j]-A[i])/3.6);s+=Y[j]*a;w+=a;}H[i]=s/w;}
  const h0=H[first],h1=H[last],L=A[last]-A[first];if(L<=0||Math.abs(h0-h1)>L*DESIGN)return null;
  for(let i=first+1;i<last;i++){let a=A[i]-A[first],b=A[last]-A[i];H[i]=clamp(H[i],Math.max(h0-DESIGN*a,h1-DESIGN*b),Math.min(h0+DESIGN*a,h1+DESIGN*b));}
  // Repeated endpoint-preserving local curvature smoothing and forward/backward grade projection.
  function project(){for(let i=first+1;i<last;i++){let d=(A[i]-A[i-1])*DESIGN;H[i]=clamp(H[i],H[i-1]-d,H[i-1]+d);}for(let i=last-1;i>first;i--){let d=(A[i+1]-A[i])*DESIGN;H[i]=clamp(H[i],H[i+1]-d,H[i+1]+d);}}
  for(let k=0;k<12;k++){const a=H.slice();for(let i=first+1;i<last;i++){let u=(A[i]-A[i-1])/(A[i+1]-A[i-1]);H[i]=.73*a[i]+.27*mix(a[i-1],a[i+1],u);}project();}
  project();for(let i=0;i<n;i++)W[i]=clamp(4.55+.38*Math.abs(Y[i]-H[i]),4.55,BLEND);
  const fit=stats(Y.map((v,i)=>Math.abs(v-H[i])));return {D,X,A,Y,H,W,fit};
 }
 // Exact nearest polyline segment in the local physical neighborhood. Continuous distance and
 // station interpolation, avoiding the old approximate Newton branch switching.
 function station(q,x,d){let p=q.vertical,D=p.D,X=p.X,last=D.length-1,lo=Math.max(0,Math.floor((d-q.a-10.5)/PROFILE_STEP)),hi=Math.min(last-1,Math.ceil((d-q.a+10.5)/PROFILE_STEP)),best=Infinity,s=q.a,z=X[0];
  for(let i=lo;i<=hi;i++){let dx=X[i+1]-X[i],dz=D[i+1]-D[i],u=clamp(((x-X[i])*dx+(d-D[i])*dz)/(dx*dx+dz*dz),0,1),px=X[i]+dx*u,pz=D[i]+dz*u,m=(x-px)**2+(d-pz)**2;if(m<best){best=m;s=pz;z=px;}}
  if(!Number.isFinite(best)){let i=d<q.a?0:last;best=(x-X[i])**2+(d-D[i])**2;s=D[i];z=X[i];}
  return {s,dist:Math.sqrt(best),signed:x<z?-1:1};}
 function interp(q,s,key){let p=q.vertical,f=clamp((s-q.a)/PROFILE_STEP,0,p.D.length-1),i=Math.min(p.D.length-2,Math.floor(f)),u=clamp((s-p.D[i])/(p.D[i+1]-p.D[i]),0,1);return mix(p[key][i],p[key][i+1],u);}
 function guard(q,c,o,x,d){let m=base.profile(c,o).center,g=sm((Math.abs(x-m)-2.8)/.36);if(g<=0)return 0;
  let b=branch.layout(c);if(b){let z=local(b,c,o);if(z>b.a&&z<b.b&&Math.abs(branch.off(b,z))>.10){g*=sm((Math.abs(x-branch.position(b,z))-2.05)/.95);if(g<=0)return 0;}}
  for(let s of q.ss){let dx=Math.max(s.lo[0]-x,x-s.hi[0],0),dz=Math.max(s.lo[1]-d,d-s.hi[1],0),dist=Math.hypot(dx,dz);if(dist<.15)return 0;if(dist<1.75)g*=sm((dist-.15)/1.60);if(g<1e-9)return 0;}
  return g;
 }
 function shape(q,c,o,x,y){if(!q)return y;let d=local(q,c,o);if(d<q.a-BLEND||d>q.b+BLEND||Math.abs(x-pos(q,clamp(d,q.a,q.b)))>BLEND*4.8)return y;const st=station(q,x,d),r=interp(q,st.s,'W');if(st.dist>=r)return y;
  const g=guard(q,c,o,x,d);if(g<=0)return y;const weight=(1-sm((st.dist-HALF)/(r-HALF)))*g,bed=interp(q,st.s,'H')+.018*(1-Math.min(1,st.dist/HALF)**2);
  return mix(y,bed,weight);
 }
 function height(q,c,o,x){return shape(q,c,o,x,raw(c,o,x));}
 function materialFor(q,c,o,x,m){const a=oldMaterial(c,o,x,m);if(!q)return a;let d=local(q,c,o);if(d<q.a-MAT||d>q.b+MAT||Math.abs(x-pos(q,clamp(d,q.a,q.b)))>MAT*4.8)return a;const st=station(q,x,d);if(st.dist>=MAT||guard(q,c,o,x,d)<=0)return a;let b=st.signed*st.dist*3.2/HALF;return Math.abs(b)<Math.abs(a)?b:a;}
 const grids=new Map();function grid(tx){if(tx===0n)return base.xs;if(grids.has(tx))return grids.get(tx);const [lo,hi]=extent(tx),x=Array.from({length:COLS},(_,i)=>i===COLS-1?hi:lo+i*TILE/(COLS-1));grids.set(tx,x);return x;}
 function sample(q,c,o,x){let p=base.canonical(c,o),r=Math.min(base.ROWS-1,Math.floor(p.o/base.STEP)),u=(p.o-r*base.STEP)/base.STEP,tx=tileX(x),xs=grid(tx),step=tx?TILE/(COLS-1):base.DX;
  let j=clamp(Math.floor((x-xs[0])/step),0,xs.length-2);while(j+1<xs.length-1&&x>xs[j+1])j++;while(j>0&&x<xs[j])j--;let v=clamp((x-xs[j])/(xs[j+1]-xs[j]),0,1);
  const h=(k,z)=>{let a=base.canonical(p.c,z);return Math.fround(height(q,a.c,a.o,xs[k]));};let a=h(j,r*base.STEP),b=h(j+1,r*base.STEP),d=h(j,(r+1)*base.STEP),e=h(j+1,(r+1)*base.STEP);return u<=v?a+(b-a)*v+(e-b)*u:a+(e-d)*v+(d-a)*u;
 }
 function solids(start){let out=[];for(let i=-1;i<=N;i++)for(let p of asset.layout(start+BigInt(i)))out.push({id:p.id,lo:[p.solid.min[0],p.solid.min[2]+i*LEN],hi:[p.solid.max[0],p.solid.max[2]+i*LEN]});return out;}
 function preflight(start){let ss=solids(start),P=[];for(let i=0;i<=SPAN*4;i++){let d=i/4,q=at(start,d),m=base.profile(q.c,q.o).center,b=branch.layout(q.c),off=b?branch.off(b,local(b,q.c,q.o)):0;P.push({d,main:m,oldBranch:m+off,off});}
  const clear=(x,d,p)=>{if(Math.abs(x-p.main)>2.35&&Math.abs(p.off)>1.25&&Math.abs(x-p.oldBranch)<3.3)return false;for(let s of ss){let dx=Math.max(s.lo[0]-x,x-s.hi[0],0),dz=Math.max(s.lo[1]-d,d-s.hi[1],0);if(dx*dx+dz*dz<CLEAR**2)return false;}return true;};
  let choices=[],fresh=domain?.has(start);for(let side of (fresh?[domain.side(start)]:[-1,1]))for(let reach of [15.7,18.2,21]){let target=(side>0?RIGHT:LEFT)+side*reach,aGood=[],bGood=[];
   for(let a=fresh?18:1.5;a<50;a+=1.5)for(let len of [24,28,32,36,40,44]){let ok=true;for(let j=Math.ceil(a*4);j<=Math.floor((a+len)*4);j++){let p=P[j],x=mix(p.main,target,sm((p.d-a)/len));if(!clear(x,p.d,p)){ok=false;break;}}if(ok)aGood.push({a,len});}
   for(let b=SPAN-(fresh?18:1.5);b>SPAN-50;b-=1.5)for(let len of [24,28,32,36,40,44]){let ok=true;for(let j=Math.ceil((b-len)*4);j<=Math.floor(b*4);j++){let p=P[j],x=mix(target,p.main,sm((p.d-(b-len))/len));if(!clear(x,p.d,p)){ok=false;break;}}if(ok)bGood.push({b,len2:len});}
   let group=[];for(let a of aGood)for(let b of bGood)if(b.b-b.len2-a.a-a.len>=16){const salt=5000+Math.round(a.a*7)+Math.round(b.b*3)+a.len*17+b.len2*31+side*8+Math.round(reach*10),score=(a.len+b.len2)*1.75+(b.b-a.a)+base.hash(start,salt)*3;group.push({id:(-start-1n)+'-natural-'+(side<0?'L':'R'),start,side,target,reach,...a,...b,score,wave:.35+.45*base.hash(start,salt+1),phase:base.hash(start,salt+2)*Math.PI*2,ss});}
   choices.push(...group.sort((a,b)=>b.score-a.score).slice(0,16));}
  return {choices,ss,P,clear};}
 function grade(q,step=.125){let max=0,minY=Infinity,maxY=-Infinity,far=0,len=0,cut=[];
  for(let lane of [-.35,0,.35]){let last=null;for(let i=0;i<=Math.ceil((q.b-q.a)/step);i++){let d=Math.min(q.b,q.a+i*step),p=at(q.start,d),x=pos(q,d)+lane*Math.hypot(1,derivative(q,d)),y=sample(q,p.c,p.o,x);if(last){let ds=Math.hypot(x-last[0],d-last[1]);if(ds>1e-9){max=Math.max(max,Math.abs(y-last[2])/ds);if(lane===0)len+=ds;}}last=[x,d,y];minY=Math.min(minY,y);maxY=Math.max(maxY,y);far=Math.max(far,q.side>0?x-RIGHT:LEFT-x);cut.push(Math.abs(raw(p.c,p.o,x)-y));if(!Number.isFinite(y)||max>MAXGRADE)return null;}}
  let fit=stats(cut);if(far<TILE||fit.mean>CUT_MEAN||fit.p95>CUT_P95||fit.max>CUT_MAX)return null;return {maxGrade:max,minY,maxY,far,arcLength:len,cutFill:fit};}
 function generate(start){let p=preflight(start),ranked=[];
  for(let q of p.choices){q.vertical=vertical(q);if(!q.vertical)continue;let v=q.vertical.fit;if(v.mean>1.1||v.p95>2.2||v.max>4.1)continue;ranked.push(q);}
  ranked.sort((a,b)=>{let score=q=>q.vertical.fit.mean+q.vertical.fit.p95*.8+q.vertical.fit.max*.18-q.score*.0005;return score(a)-score(b);});
  for(let q of ranked.slice(0,48)){let fine=true;for(let d=q.a;d<=q.b+1e-9;d+=.125){let p0=at(start,Math.min(d,q.b)),m=base.profile(p0.c,p0.o).center,b=branch.layout(p0.c),off=b?branch.off(b,local(b,p0.c,p0.o)):0;if(!p.clear(pos(q,d),d,{main:m,oldBranch:m+off,off})){fine=false;break;}}if(!fine)continue;let g=grade(q);if(g)return {...q,...g,guards:{clearRadius:CLEAR,gradeLimit:MAXGRADE,sourceSolidCount:p.ss.length,choices:p.choices.length,naturalCandidates:ranked.length,cutLimits:[CUT_MEAN,CUT_P95,CUT_MAX]}};}
  return null;
 }
 function layout(c){if(asyncResolver)return asyncResolver.layout(c);let start=block(c);if(start===null)return null;let k=String(start);if(plans.has(k)){let q=plans.get(k);plans.delete(k);plans.set(k,q);return q;}if(plans.size>=MAXPLAN)plans.delete(plans.keys().next().value);let q=generate(start);plans.set(k,q);return q;}
 function adjust(c,o,x,y){return shape(layout(c),c,o,x,y);}
 function roadCoord(c,o,x,m){return materialFor(layout(c),c,o,x,m);}
 function sideHeight(c,o,x){let p=base.canonical(c,o);return height(layout(p.c),p.c,p.o,x);}
 function choose(p,side,dir){if(p.lateral||p.branch||Math.abs(p.lane)>.4)return false;const q=layout(p.c);if(!q||side!==q.side)return false;let d=local(q,p.c,p.o),from=dir>=0?'a':'b',yes=from==='a'?d>=q.a-1.8&&d<=q.a+.00001:d>=q.b-.00001&&d<=q.b+1.8;if(!yes)return false;p.lateral={id:q.id,start:q.start,from,entered:false};return true;}
 function active(p){if(!p.lateral)return null;const q=layout(p.c);return q&&q.start===p.lateral.start&&q.id===p.lateral.id?q:null;}
 function update(p){if(!p.lateral)return;const q=active(p);if(!q){p.lateral=null;return;}let d=local(q,p.c,p.o),inside=d>=q.a&&d<=q.b;if(inside)p.lateral.entered=true;else if(p.lateral.entered||p.lateral.from==='a'&&(d<q.a-1.8||d>q.b)||p.lateral.from==='b'&&(d>q.b+1.8||d<q.a))p.lateral=null;}
 function move(core,p,delta,side=0){if(!p.lateral&&Math.abs(side)>1e-7)choose(p,Math.sign(side),Math.sign(delta)||1);const q=active(p);if(!q)return branch.move(core,p,delta,side);let d=local(q,p.c,p.o),sign=Math.sign(delta),left=Math.abs(delta);while(left>1e-9){let s=Math.min(.16,left);d+=sign*s/Math.hypot(1,derivative(q,d));left-=s;}let a=at(q.start,d);p.c=a.c;p.o=a.o;p.lane=clamp(p.lane+side,-.35,.35);update(p);return p;}
 function camera(core,sideCore,p){const q=active(p);if(!q){let z=branch.camera(core,p);return {...z,tx:0n,lateral:null};}const d=local(q,p.c,p.o),s=derivative(q,d),x=pos(q,d)+p.lane*Math.hypot(1,s),tx=tileX(x),y=tx===0n?core.contact(p.c,p.o,x):sideCore.contact(p.c,p.o,tx,x);return {e:[x,y+1.68,-p.o],angle:Math.atan(s),branch:null,tx,lateral:q.id};}
 function describe(c){const q=layout(c);if(!q)return null;const {vertical,ss,...a}=q;return {...a,verticalFit:vertical.fit,start:String(q.start)};}
 function profileBytes(){let n=0;for(let q of plans.values())if(q)for(let key of ['D','X','A','Y','H','W'])n+=q.vertical[key].byteLength;return n;}
 return {layout,generate,preflight,vertical,grade,adjust,roadCoord,sideHeight,height,raw,shape,sample,pos,derivative,station,tileX,tileKey,extent,choose,move,camera,active,describe,profileBytes,plans,MAXPLAN,MAXGRADE,HALF,BLEND,CLEAR,TILE,COLS,LEFT,RIGHT,START,SPAN,CUT_MEAN,CUT_P95,CUT_MAX};
}
if(typeof module!=='undefined')module.exports={createWinterLateralNetwork};
