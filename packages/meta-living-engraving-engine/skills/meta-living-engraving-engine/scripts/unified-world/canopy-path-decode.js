/* Exact original analytic tube grammar; compact descriptors recreate the existing canopy geometry. */
function rebuildForest(records){
 const p=[],ind=[],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scl=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>scl(a,1/Math.max(Math.sqrt(dot(a,a)),1e-8)),mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t),round=x=>Math.round(x*1e5)/1e5;
 const path=(points,rs,n,phase,rough)=>{
  let base=p.length/3;
  for(let j=0;j<points.length;j++){let q=points[j],r=rs[j],t=unit(sub(points[Math.min(points.length-1,j+1)],points[Math.max(0,j-1)])),axis=unit(cross(t,Math.abs(t[1])<.94?[0,1,0]:[1,0,0])),b=cross(t,axis);
   for(let k=0;k<n;k++){let theta=k*2*Math.PI/n,rr=r*(1+rough*(Math.sin(theta*3+phase+j*.88)+.45*Math.cos(theta*5-j*.63))),a=add(q,add(scl(axis,rr*Math.cos(theta)),scl(b,rr*Math.sin(theta))));p.push(round(a[0]),round(a[1]),round(a[2]));}}
  for(let j=0;j<points.length-1;j++)for(let k=0;k<n;k++){let a=base+j*n+k,b=base+j*n+(k+1)%n,c=b+n,d=a+n;ind.push(a,b,c,a,c,d)}
  for(let k=1;k<n-1;k++){ind.push(base,base+k+1,base+k);let q=base+(points.length-1)*n;ind.push(q,q+k,q+k+1)}
 };
 for(let r of records){if(r[0]==='generic')path(...r.slice(1));else if(r[0]==='branch'){let [_,a,b,bend,k,rad,n,phase]=r,ps=[],rs=[];for(let i=0;i<k;i++){let t=i/(k-1);ps.push(add(mix(a,b,t),scl(bend,Math.sin(Math.PI*t))));rs.push(rad*(1-.88*i/(k-1))**.83)}path(ps,rs,n,phase,.13)}else if(r[0]==='vine'){let [_,q,length,bx,by,ph,r0]=r,ps=[],rs=[];for(let i=0;i<10;i++){let t=i/9;ps.push([q[0]+bx*t+.095*Math.sin(t*7+ph)*t,q[1]+by*t+.065*Math.cos(8*t+ph)*t,q[2]-length*t]);rs.push(Math.max(.0025,r0*(1-.82*i/9)))}path(ps,rs,4,ph,.03)}else if(r[0]==='weavevine'){let [_,q,length,bx,by,ph,r0,pp]=r,ps=[],rs=[];for(let i=0;i<10;i++){let t=i/9;ps.push([q[0]+bx*t+.10*Math.sin(t*7+ph)*t,q[1]+by*t+.08*Math.cos(8*t+ph)*t,q[2]-length*t]);rs.push(Math.max(.0025,r0*(1-.82*i/9)))}path(ps,rs,4,pp,.03)}else throw Error('unknown compact path')}
 return {p,ind}
}
if(typeof module!=='undefined')module.exports=rebuildForest;
function unpackPaths(bytes){let d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),i=0;function u(){let v=d.getUint8(i);i++;return v}function f(){let v=d.getFloat64(i,true);i+=8;return v}function vec(){return [f(),f(),f()]}let n=d.getUint32(i,true);i+=4;const records=[];for(let j=0;j<n;j++){let t=u();if(t===0){let k=u(),n=u(),ph=f(),rough=f(),pts=[],rs=[];for(let g=0;g<k;g++)pts.push(vec());for(let g=0;g<k;g++)rs.push(f());records.push(['generic',pts,rs,n,ph,rough])}else if(t===1){let k=u(),n=u(),a=vec(),b=vec(),bend=vec(),r=f(),ph=f();records.push(['branch',a,b,bend,k,r,n,ph])}else if(t===2){records.push(['vine',vec(),f(),f(),f(),f(),f()])}else if(t===3){records.push(['weavevine',vec(),f(),f(),f(),f(),f(),f()])}else throw Error('bad compact path tag')}if(i!==bytes.byteLength)throw Error('compact byte count mismatch');return records}
if(typeof module!=='undefined')module.exports={rebuildForest,unpackPaths};
