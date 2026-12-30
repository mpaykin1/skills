/** Source-derived connected-world primitives. No project coordinates, meshes, textures or assets. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth01=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,t)=>a.map(v=>v*t),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1)),lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
export function cubicXZ(c,t){const q=1-t;return [0,1].map(k=>q*q*q*c[0][k]+3*q*q*t*c[1][k]+3*q*t*t*c[2][k]+t*t*t*c[3][k]);}
export function tangentXZ(c,t){const q=1-t;return [0,1].map(k=>3*q*q*(c[1][k]-c[0][k])+6*q*t*(c[2][k]-c[1][k])+3*t*t*(c[3][k]-c[2][k]));}
/**
 * Build a continuous top surface from exact source edge to exact source edge.
 * Callers own/authorize all edges and profile callbacks. endEdge may be two exact donor-edge
 * endpoints or a full matching row. No detached facade cards or overlapping stand-ins.
 * Profile receives real world lateral station coordinates; preserve endpoints verbatim.
 * Output includes corner tuples P.xyz,N.xyz,M in original order plus actual center track.
 */
export function buildConnectedRibbon({curves,steps,startEdge,endEdge,halfWidth,roadHalfWidth,profile,material,skirt=null}) {
 if(!Array.isArray(curves)||!curves.length||curves.length!==steps.length)throw Error('invalid curve plan');
 if(!Array.isArray(startEdge)||startEdge.length<3||!startEdge.every(finite3))throw Error('exact start edge required');
 if(!Array.isArray(endEdge)||![2,startEdge.length].includes(endEdge.length)||!endEdge.every(finite3))throw Error('exact donor edge required');
 if(typeof halfWidth!=='function'||typeof roadHalfWidth!=='function'||typeof profile!=='function'||typeof material!=='function')throw Error('source callbacks required');
 const C=startEdge.length,N=steps.reduce((a,b)=>a+b,0);if(!steps.every(s=>Number.isInteger(s)&&s>0))throw Error('invalid steps');
 for(let k=1;k<curves.length;k++) if(Math.hypot(...sub(curves[k-1][3],curves[k][0]))>1e-8)throw Error('disconnected control path');
 const rows=[],centers=[],stations=[],data=[],faces=[];
 for(let k=0,iAll=0;k<curves.length;k++)for(let i=k===0?0:1;i<=steps[k];i++,iAll++){
  const t=i/steps[k],p=cubicXZ(curves[k],t),d=tangentXZ(curves[k],t),len=Math.hypot(...d);
  if(!(len>1e-8))throw Error('zero tangent');
  const u=iAll/N,right=[d[1]/len,-d[0]/len],hw=halfWidth(u),lane=roadHalfWidth(u);
  if(!(hw>0&&lane>0&&lane<=hw+1e-10))throw Error('invalid road/terrain width');
  const row=[];
  for(let j=0;j<C;j++){const f=j/(C-1),off=(2*f-1)*hw,x=p[0]+right[0]*off,z=p[1]+right[1]*off;
   let v=[x,profile({x,z,u,off,lane,hw,index:iAll,column:j}),z];
   if(iAll===0)v=startEdge[j].slice();
   if(iAll===N)v=endEdge.length===C?endEdge[j].slice():lerp(endEdge[0],endEdge[1],f);
   if(!finite3(v))throw Error('non-finite source/profile');
   const m=material({u,off,lane,hw,p:v});if(!Number.isInteger(m))throw Error('invalid material role');
   row.push({p:v,m});
  }
  rows.push(row);const m=(C-1)/2,lo=Math.floor(m);centers.push(lerp(row[lo].p,row[Math.ceil(m)].p,m-lo));stations.push({u,hw,lane,right});
 }
 function n(i,j){const a=rows[Math.max(0,i-1)][j].p,b=rows[Math.min(N,i+1)][j].p,c=rows[i][Math.max(0,j-1)].p,d=rows[i][Math.min(C-1,j+1)].p;
  const q=unit(cross(sub(b,a),sub(d,c)));return q[1]>=0?q:mul(q,-1);}
 function tri(a,b,c,na,nb,nc,m){const aa=[a,b,c];faces.push(aa);data.push(...a,...na,m,...b,...nb,m,...c,...nc,m);}
 for(let i=0;i<N;i++)for(let j=0;j<C-1;j++){const a=rows[i][j],b=rows[i+1][j],c=rows[i+1][j+1],d=rows[i][j+1],na=n(i,j),nb=n(i+1,j),nc=n(i+1,j+1),nd=n(i,j+1);
  tri(a.p,b.p,c.p,na,nb,nc,a.m);tri(a.p,c.p,d.p,na,nc,nd,a.m);}
 const topTriangleCount=faces.length;
 if(skirt)for(const j of [0,C-1])for(let i=0;i<N;i++){const a=rows[i][j].p,b=rows[i+1][j].p,u=i/N,v=(i+1)/N;const c=skirt(b,v),d=skirt(a,u);
  if(c===null||d===null)continue;if(!finite3(c)||!finite3(d))throw Error('invalid skirt');
  const m=material({u,off:Infinity,lane:stations[i].lane,hw:stations[i].hw,p:a,skirt:true});
  const f=j===0?[[a,d,c],[a,c,b]]:[[a,b,c],[a,c,d]];
  for(const [x,y,z] of f){const normal=unit(cross(sub(y,x),sub(z,x)));tri(x,y,z,normal,normal,normal,m);}
 }
 return {corners:new Float32Array(data),faces,rows,centers,stations,topTriangleCount,routeLength:centers.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-centers[i][0],p[2]-centers[i][2]),0)};
}
/** Complete source triangles only. Copy P/N/material tuples with an actual rigid yaw+uniform scale. */
export function transferSourceTriangles(source, {first=0,count=source.length/7,origin,destination,yaw=0,scale=1,materialMap=m=>m,select=m=>true}) {
 if(!(source instanceof Float32Array)||source.length%21!==0||!Number.isInteger(first)||!Number.isInteger(count)||first%3||count%3||first<0||count<=0||(first+count)*7>source.length)throw Error('source triangle range incomplete');
 if(!finite3(origin)||!finite3(destination)||!(scale>0)||!Number.isFinite(yaw))throw Error('invalid rigid source transform');
 const identity=yaw===0&&scale===1&&origin.every((v,i)=>Object.is(v,destination[i]));
 const cs=Math.cos(yaw),sn=Math.sin(yaw),out=[],rot=(x,z)=>[cs*x-sn*z,sn*x+cs*z];
 for(let i=first;i<first+count;i+=3){const ms=[source[i*7+6],source[(i+1)*7+6],source[(i+2)*7+6]],take=ms.map(select);
  if(take.some(Boolean)&&!take.every(Boolean))throw Error('cannot partly transfer one triangle');
  if(!take[0])continue;
  for(let j=0;j<3;j++){const k=(i+j)*7,p=[source[k]-origin[0],source[k+1]-origin[1],source[k+2]-origin[2]],r=rot(p[0],p[2]),n=rot(source[k+3],source[k+5]),m=materialMap(ms[j]);
   if(!Number.isInteger(m))throw Error('invalid material namespace');
   if(identity)out.push(...source.subarray(k,k+6),m);else out.push(destination[0]+scale*r[0],destination[1]+scale*p[1],destination[2]+scale*r[1],n[0],source[k+4],n[1],m);
  }
 }
 if(!out.length||out.length%21)throw Error('no complete triangles transferred');return new Float32Array(out);
}
/** Exact reversible byte-plane differential; receipt equality is mandatory before accepting any lossless codec. */
export function encodeDeltaPlanes(raw,stride){if(!(raw instanceof Uint8Array)||!Number.isInteger(stride)||stride<1||raw.length%stride)throw Error('invalid byte records');const n=raw.length/stride,out=new Uint8Array(raw.length);
 for(let c=0;c<stride;c++){let q=0;for(let i=0;i<n;i++){const x=raw[i*stride+c];out[c*n+i]=(x-q)&255;q=x;}}return out;}
export function decodeDeltaPlanes(packed,stride){if(!(packed instanceof Uint8Array)||!Number.isInteger(stride)||stride<1||packed.length%stride)throw Error('invalid planes');const n=packed.length/stride,out=new Uint8Array(packed.length);
 for(let c=0;c<stride;c++){let q=0;for(let i=0;i<n;i++){q=(q+packed[c*n+i])&255;out[i*stride+c]=q;}}return out;}
/** Vertical ray through triangle; no bounding box is counted as a physical support. */
export function verticalRayY(x,z,tri,eps=1e-9){const [a,b,c]=tri;const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],rx=x-a[0],rz=z-a[2],det=dx*ez-dz*ex;
 if(Math.abs(det)<eps)return null;const u=(rx*ez-rz*ex)/det,v=(dx*rz-dz*rx)/det;
 if(u<-eps||v<-eps||u+v>1+eps)return null;return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);}
export function auditRoute({center,groups,offsets=[-1.1,0,1.1],intended,clearance=3.4,tolerance=.055}){
 if(!Array.isArray(center)||center.length<2||!center.every(finite3)||!Array.isArray(groups)||typeof intended!=='function')throw Error('explicit route/triangle groups required');
 const sample=[],bad=[];let maxGrade=0;
 for(let i=0;i<center.length;i++){const p=center[i],a=center[Math.max(0,i-1)],b=center[Math.min(center.length-1,i+1)],d=sub(b,a),L=Math.hypot(d[0],d[2]);if(!(L>1e-8))throw Error('zero route tangent');
  if(i){const q=center[i-1];maxGrade=Math.max(maxGrade,Math.abs(p[1]-q[1])/Math.hypot(p[0]-q[0],p[2]-q[2]));}
  const right=[d[2]/L,-d[0]/L];
  for(const off of offsets){const x=p[0]+off*right[0],z=p[2]+off*right[1],hits=[];
   for(const g of groups)for(const tri of g.triangles){const y=verticalRayY(x,z,tri);if(y!==null)hits.push({group:g.id,y});}
   const support=hits.filter(h=>intended(h.group,i,off));const floor=support.length?Math.max(...support.map(h=>h.y)):null;
   const blockers=floor===null?[]:hits.filter(h=>h.y>floor+tolerance&&h.y<floor+clearance);
   const q={station:i,offset:off,floor,blockers};sample.push(q);if(floor===null||blockers.length)bad.push(q);
  }
 }
 return {sampleCount:sample.length,failed:bad,pass:!bad.length,maxGrade};
}
/** World clock transaction: no changing simulation time/motion while an actual surface is inspected. */
export class InspectionClock {
 constructor(){this.time=0;this.last=null;this.inspection=null;this.resumeHold=false;}
 step(now){if(!Number.isFinite(now))throw Error('time');const d=this.last===null?0:clamp(now-this.last,0,100);this.last=now;if(this.inspection!==null||this.resumeHold){this.resumeHold=false;return {time:this.time,delta:0};}this.time+=d;return {time:this.time,delta:d};}
 begin(actualHit,snapshot){if(this.inspection||!actualHit||!finite3(actualHit.position)||!Number.isFinite(actualHit.distance)||actualHit.distance<=0)throw Error('actual surface hit required');this.inspection=structuredClone(snapshot);return this.inspection;}
 release(){if(this.inspection===null)return null;const s=this.inspection;this.inspection=null;this.resumeHold=true;return s;}
}
/** Spatially continuous rail sampler. No scene switch, teleport or menu. */
export function railSampler(points){if(points.length<2||!points.every(finite3))throw Error('physical rail required');const d=[0];for(let i=1;i<points.length;i++)d.push(d.at(-1)+Math.hypot(...sub(points[i],points[i-1])));
 if(!(d.at(-1)>0))throw Error('zero rail');return {length:d.at(-1),at(distance){const x=clamp(distance,0,d.at(-1));let l=0,h=d.length-1;while(h-l>1){let m=(l+h)>>1;if(d[m]<=x)l=m;else h=m;}return lerp(points[l],points[h],(x-d[l])/(d[h]-d[l]||1));}};
}
