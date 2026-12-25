const assert=require('assert'),{m14gBoxPoints,m14gCameraPlan,m14gCenterHit}=require('./inspect-safe.js');
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=v=>Math.hypot(...v),finite=v=>v.every(Number.isFinite);
function rot(p,yaw,pitch){let c=Math.cos(yaw),s=Math.sin(yaw),q=[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c],a=Math.cos(pitch),b=Math.sin(pitch);return[q[0],q[1]*a-q[2]*b,q[1]*b+q[2]*a];}
function box(size,yaw,pitch){let bounds=m14gBoxPoints(size).map(p=>rot(p,yaw,pitch)),witnesses=[];for(let axis=0;axis<3;axis++)for(let sign of [-1,1]){let n=[0,0,0],p=[0,0,0];n[axis]=sign;p[axis]=sign*size[axis]/2;witnesses.push({p:rot(p,yaw,pitch),normal:rot(n,yaw,pitch),twoSided:false});}return{bounds,witnesses};}
let ring={bounds:m14gBoxPoints([.22,5.84,5.84]),witnesses:[]};for(let i=0;i<48;i++)for(let j=0;j<4;j++){let a=i*Math.PI*2/48,b=j*Math.PI/2,r=2.80+.12*Math.cos(b);ring.witnesses.push({p:[.11*Math.sin(b),r*Math.cos(a),r*Math.sin(a)],normal:[Math.sin(b),Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a)],twoSided:false});}
const shapes=[box([.052,.509,.239],.29,.12),box([.24,.40,3.82],1.22,.09),box([.038,.153,.078],.17,.33),ring,box([14,9,6],.78,.09)];
let checks=0,plans=0,clamps=0,nearMin=Infinity,clearMin=Infinity,maxRatio=0,maxRelativeDepthError=0,witnessVerified=0,unchangedRequest=0;
const ok=(v)=>{assert(v);checks++;};
for(let q of shapes)for(let aspect of [390/730,844/390])for(let iso of [true,false])for(let j=0;j<160;j++){let z=1-2*(j+.5)/160,phi=j*2.399963229728653,n=[Math.sqrt(1-z*z)*Math.cos(phi),z,Math.sqrt(1-z*z)*Math.sin(phi)],extent=Math.max(...q.bounds.map(len));for(let requested of [extent*.23,extent*.40,extent*1.2,extent*4,extent*12]){
 let p=m14gCameraPlan(q.bounds,q.witnesses,n,requested,aspect,iso);plans++;ok(p.requested===requested&&p.distance>=requested&&p.near>0&&p.far>p.near&&finite([p.distance,p.near,p.far]));
 if(p.clamped)clamps++;else{unchangedRequest++;ok(p.distance===requested)}
 for(let x of q.bounds){let d=p.distance-dot(x,p.direction);ok(d>p.near&&d<p.far);clearMin=Math.min(clearMin,d-p.near);let dz=d*d*(1/p.near-1/p.far)/(2**24-1);maxRelativeDepthError=Math.max(maxRelativeDepthError,dz/d);}
 nearMin=Math.min(nearMin,p.near);maxRatio=Math.max(maxRatio,p.far/p.near);
 if(p.frontFacing>0){let h=Math.hypot(n[0],n[2]),right=h>1e-8?[n[2]/h,0,-n[0]/h]:[1,0,0],up=[n[1]*right[2]-n[2]*right[1],n[2]*right[0]-n[0]*right[2],n[0]*right[1]-n[1]*right[0]],tan=Math.tan(47*Math.PI/360);let good=q.witnesses.some(w=>{let d=p.distance-dot(w.p,n),facing=dot(w.normal,n)*p.distance-dot(w.normal,w.p)>1e-7;return facing&&d>p.near&&Math.abs(dot(w.p,right))/(d*tan*aspect)<.75&&Math.abs(dot(w.p,up))/(d*tan)<.75});ok(good);witnessVerified++;}
 }}
// Explicit axial and near-pole directions, fallback selection box and no permanent requested zoom mutation.
for(let n of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){let b=m14gBoxPoints([.052,.509,.239]);let p=m14gCameraPlan(b,[],n,.065,.534,true);ok(p.distance>=.065&&p.clearance>p.near);}
for(let f of [()=>m14gBoxPoints([0,0,0]),()=>m14gBoxPoints([1,NaN,2]),()=>m14gCameraPlan([],[],[1,0,0],1,1,true),()=>m14gCameraPlan(m14gBoxPoints([1,1,1]),[],[0,0,0],1,1,true),()=>m14gCameraPlan(m14gBoxPoints([1,1,1]),[],[1,0,0],0,1,true),()=>m14gCameraPlan(m14gBoxPoints([1,1,1]),[],[1,0,0],1,0,true),()=>m14gCameraPlan(m14gBoxPoints([1,1,1]),[{p:[0,0,0],normal:[0,NaN,0]}],[1,0,0],1,1,true)]){assert.throws(f);checks++;}
// Exact source triangle center-ray fixture: solid closed boxes retain a direct surface
// at the maximum safe support distance, while the actual hollow torus center does not.
let centerRaySolid=0,centerRayMiss=0;
function trianglesBox(size,yaw,pitch){let q=m14gBoxPoints(size),f=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],out=[];for(let z of f)for(let i of [z[0],z[1],z[2],z[0],z[2],z[3]])out.push(...rot(q[i],yaw,pitch));return new Float32Array(out);}
for(let [size,yaw,pitch] of [[[.052,.509,.239],.29,.12],[[.24,.40,3.82],1.22,.09],[[.038,.153,.078],.17,.33]]){let tr=trianglesBox(size,yaw,pitch),q=box(size,yaw,pitch);for(let j=0;j<400;j++){let z=1-2*(j+.5)/400,phi=j*2.399963229728653,n=[Math.sqrt(1-z*z)*Math.cos(phi),z,Math.sqrt(1-z*z)*Math.sin(phi)],p=m14gCameraPlan(q.bounds,[],n,.23*Math.max(...q.bounds.map(len)),.534,true),t=m14gCenterHit(tr,p.direction,p.distance,p.near,p.far,0);ok(t!==null&&t>=p.near&&t<=p.far);centerRaySolid++;}}
let tr=[];function ringP(i,j){let a=i*Math.PI*2/48,b=j*Math.PI*2/8,r=2.80+.12*Math.cos(b);return[.11*Math.sin(b),r*Math.cos(a),r*Math.sin(a)]}
for(let i=0;i<48;i++)for(let j=0;j<8;j++){let a=ringP(i,j),b=ringP(i+1,j),c=ringP(i+1,j+1),d=ringP(i,j+1);tr.push(...a,...b,...c,...a,...c,...d);}tr=new Float32Array(tr);
for(let n of [[1,0,0],[-1,0,0]]){let p=m14gCameraPlan(ring.bounds,[],n,.9,.534,true);ok(m14gCenterHit(tr,p.direction,p.distance,p.near,p.far,0)===null);centerRayMiss++;let v=m14gCameraPlan(ring.bounds,ring.witnesses,n,.9,.534,true);ok(v.distance>p.distance);}
let plane=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]);ok(m14gCenterHit(plane,[0,0,1],1,.01,3,1)===1);ok(m14gCenterHit(plane,[0,0,-1],1,.01,3,1)===null);assert.throws(()=>m14gCenterHit(new Float32Array(8),[0,0,1],1,.01,3,1));checks++;
ok(clamps>0&&unchangedRequest>0&&maxRelativeDepthError<.002);
console.log(JSON.stringify({checks,negative:8,centerRaySolid,centerRayMiss,plans,clamps,unchangedRequest,witnessVerified,nearMin,clearMin,maxRatio,maxRelativeDepthError,shapes:5}));
