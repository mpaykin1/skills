// Winter R6: deterministic, signed chunk coordinates with a bounded streamed road corridor.
const WINTER_BRANCH_REV='R6';
function createBranchWinterTerrain({sourceHeight,sourceNormal,sourceRoad,seed=10429,gateZ,left,rightOpen,dx,groundAdjust=(c,o,x,y)=>y,roadCoord=(c,o,x,m)=>x-m}) {
 if(![gateZ,left,rightOpen,dx].every(Number.isFinite)||dx<=0||rightOpen<=left||left>-11||rightOpen<11||[sourceHeight,sourceNormal,sourceRoad].some(v=>typeof v!=='function'))throw Error('invalid source gate; use a sufficiently wide center-aligned corridor');
 const LEN=28, ROWS=40, DX=dx, STEP=LEN/ROWS, MAX=7, schema='winter-infinite-branch-r6';
 const xs=[];for(let x=left;x<rightOpen;x+=DX){if(xs.length>1500)throw Error('gate too wide for indexed slab');xs.push(x);}// Last row follows the caller's safe source-boundary extent; do not include intersecting source surfaces.
 if(xs.length<2||(ROWS+1)*xs.length>65535)throw Error('unsupported indexed cross-section');
 const cols=xs.length, MASK=(1n<<64n)-1n, BASE=BigInt(seed);
 const mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,t)=>{let u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
 function hash(n,s){let x=(n+BigInt(s)*0x9e3779b97f4a7c15n+BASE)&MASK;x=((x^(x>>30n))*0xbf58476d1ce4e5b9n)&MASK;x=((x^(x>>27n))*0x94d049bb133111ebn)&MASK;return Number((x^(x>>31n))&0xffffffffn)/4294967295;}
 function canonical(c,o){if(!Number.isFinite(o)||Math.abs(o)>1e9)throw Error('local step out of bounds');let shift=Math.floor(o/LEN);return {c:BigInt(c)+BigInt(shift),o:o-shift*LEN};}
 function field(c,o,k,p=1){const q=canonical(c,o),pp=BigInt(p);let r=(q.c%pp+pp)%pp,b=(q.c-r)/pp;return mix(hash(b,k),hash(b+1n,k),sm(0,1,(Number(r)+q.o/LEN)/p));}
 function profile(c,o){const q=canonical(c,o);let center=(field(q.c,q.o,10,2)-.5)*14+2.2*(field(q.c,q.o,11)-.5),elev=.32+1.25*field(q.c,q.o,12,3),mountL=4+9*field(q.c,q.o,13,3),mountR=4+12*field(q.c,q.o,14,2),phase=field(q.c,q.o,15,2)*Math.PI*2,detail=field(q.c,q.o,16);let near=q.c===0n?1-sm(3,24,q.o):0;if(q.c===0n)center=mix(center,sourceRoad(gateZ-q.o),near);return {center,elev,mountL,mountR,phase,detail,near};}
 function generated(q,x){let dx=x-q.center,dist=Math.abs(dx),rut=Math.exp(-Math.pow((dist-.88)/.24,2));let flat=q.elev+.034*(1-Math.min(1,dist/3.15)**2)-.021*rut;let bank=sm(2.75,3.8,dist)*(.3+.12*Math.sin(x*1.12+q.phase))+.36*Math.exp(-Math.pow((dist-3.65)/.67,2));let mountain=sm(4.1,19,dist)*(dx<0?q.mountL:q.mountR)*(.66+.20*Math.sin(x*.51+q.phase)+.14*Math.sin(x*1.43-q.phase*2));return flat+bank+mountain;}
 function rowHeight(a,q,x){if(a.c<0n)return sourceHeight(x,gateZ-Number(a.c)*LEN-a.o);let v=generated(q,x);let y=q.near===1?sourceHeight(x,gateZ-a.o):q.near>0?mix(v,sourceHeight(x,gateZ-a.o),q.near):v;return groundAdjust(a.c,a.o,x,y);}function height(c,o,x){const a=canonical(c,o);return rowHeight(a,profile(a.c,a.o),x);}
 function normal(c,o,x){const a=canonical(c,o);if(a.c===0n&&a.o===0)return sourceNormal(x,gateZ);let v=[height(a.c,a.o,x-.05)-height(a.c,a.o,x+.05),.1,height(a.c,a.o+.05,x)-height(a.c,a.o-.05,x)];let k=Math.hypot(...v);return v.map(y=>y/k);}
 const indices=new Uint16Array(ROWS*(cols-1)*6);
 for(let r=0,k=0;r<ROWS;r++)for(let x=0;x<cols-1;x++){let a=r*cols+x,b=a+cols;indices[k++]=a;indices[k++]=a+1;indices[k++]=b+1;indices[k++]=a;indices[k++]=b+1;indices[k++]=b;}
 // 8 floats: position, normal, signed road offset, stable longitudinal texture coord.
 function makeChunk(ci){ci=BigInt(ci);if(ci<0n)throw Error('negative distance reserved for exact finite source');const verts=new Float32Array((ROWS+1)*cols*8);
  for(let r=0;r<=ROWS;r++){const o=r===ROWS?LEN:r*STEP,a=canonical(ci,o),q=profile(a.c,a.o),aM=canonical(ci,o-.05),aP=canonical(ci,o+.05),qM=profile(aM.c,aM.o),qP=profile(aP.c,aP.o),h=x=>rowHeight(a,q,x);
   for(let k=0;k<cols;k++){const x=xs[k],off=(r*cols+k)*8,y=h(x),n=ci===0n&&r===0?sourceNormal(x,gateZ):[h(x-.05)-h(x+.05),.1,rowHeight(aP,qP,x)-rowHeight(aM,qM,x)],nn=ci===0n&&r===0?1:Math.hypot(...n),tex=Number(ci%64n)*LEN+o;verts.set([x,y,-o,n[0]/nn,n[1]/nn,n[2]/nn,roadCoord(a.c,a.o,x,q.center),tex],off);}}
  return {id:(-ci-1n).toString(),ci,verts,indices};
 }
 const cache=new Map();
 function get(c){const key=c.toString();if(cache.has(key)){const chunk=cache.get(key);cache.delete(key);cache.set(key,chunk);return chunk;}if(cache.size===MAX)cache.delete(cache.keys().next().value);const v=makeChunk(c);cache.set(key,v);return v;}
 function resident(c){const hold=[];for(let j=-2;j<=4;j++){const k=c+BigInt(j);if(k>=0n)hold.push(k);}const wanted=new Set(hold.map(String));for(const k of cache.keys())if(!wanted.has(k))cache.delete(k);return hold.map(get);}
 function contact(c,o,x){const q=canonical(c,o);if(q.c<0n)return sourceHeight(x,gateZ-Number(q.c)*LEN-q.o);const m=get(q.c),r=Math.min(ROWS-1,Math.floor(q.o/STEP)),u=(q.o-r*STEP)/STEP;let k=Math.max(0,Math.min(cols-2,Math.floor((x-xs[0])/DX)));while(k+1<cols-1&&x>xs[k+1])k++;while(k>0&&x<xs[k])k--;const v=Math.max(0,Math.min(1,(x-xs[k])/(xs[k+1]-xs[k]))),j=(r*cols+k)*8,Y=m.verts,a=Y[j+1],b=Y[j+8+1],d=Y[j+cols*8+1],e=Y[j+(cols+1)*8+1];return u<=v?a+(b-a)*v+(e-b)*u:a+(e-d)*v+(d-a)*u;}
 function newTraveller(){return {c:0n,o:0,lane:0};}
 function moveTraveller(t,delta,side=0){let q=canonical(t.c,t.o+delta);if(q.c<0n)q={c:0n,o:0};t.c=q.c;t.o=q.o;t.lane=Math.max(-2.1,Math.min(2.1,t.lane+side));resident(t.c);return t;}
 function cameraPoint(t){let x=profile(t.c,t.o).center+t.lane;return [x,contact(t.c,t.o,x)+1.68,-t.o];}
 return {LEN,ROWS,STEP,DX,xs,cols,MAX,schema,seed,canonical,hash,profile,height,normal,makeChunk,resident,contact,newTraveller,moveTraveller,cameraPoint,cache,indices};
}
if(typeof module!=='undefined')module.exports={createBranchWinterTerrain};
