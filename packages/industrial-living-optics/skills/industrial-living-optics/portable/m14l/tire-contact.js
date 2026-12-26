// Original source-preserving tire contact plan. A conservative fitted plane envelopes actual road triangles inside wheel footprint.
function m14lClip(poly,axis,limit,sign){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],d=(a[axis]-limit)*sign,e=(b[axis]-limit)*sign,inside=d>=-1e-10;if(inside)out.push(a);if(inside!==(e>=-1e-10)){let f=d/(d-e);out.push(a.map((v,j)=>v+(b[j]-v)*Math.max(0,Math.min(1,f))));}}return out;}
const m14lArea=p=>Math.abs(p.reduce((s,a,i)=>{let b=p[(i+1)%p.length];return s+a[0]*b[2]-b[0]*a[2]},0))*.5;
function m14lPlan(tris,cx,cz,yaw,hx,hz){
 if(![cx,cz,yaw,hx,hz].every(Number.isFinite)||hx<=0||hz<=0||!Array.isArray(tris))throw Error('invalid wheel contact plan');let c=Math.cos(yaw),s=Math.sin(yaw),area=0,points=[];
 for(let tri of tris){let p=tri.map(v=>[c*(v[0]-cx)-s*(v[2]-cz),v[1],s*(v[0]-cx)+c*(v[2]-cz)]);p=m14lClip(p,0,-hx,1);if(p.length<3)continue;p=m14lClip(p,0,hx,-1);if(p.length<3)continue;p=m14lClip(p,2,-hz,1);if(p.length<3)continue;p=m14lClip(p,2,hz,-1);if(p.length<3)continue;let a=m14lArea(p);if(a<1e-12)continue;area+=a;for(let v of p)points.push(v);}
 let coverage=area/(4*hx*hz);if(coverage<.9999||coverage>1.0002||points.length<4)return{active:false,coverage};
 // Least-squares local slopes over actual clipped source triangle points, then exact conservative envelope.
 let mx=0,my=0,mz=0;for(let v of points){mx+=v[0];my+=v[1];mz+=v[2]}let n=points.length;mx/=n;my/=n;mz/=n;let xx=0,zz=0,xz=0,xy=0,zy=0;
 for(let v of points){let x=v[0]-mx,y=v[1]-my,z=v[2]-mz;xx+=x*x;zz+=z*z;xz+=x*z;xy+=x*y;zy+=z*y;}
 let det=xx*zz-xz*xz;if(det<1e-12)return{active:false,coverage};let sx=(xy*zz-zy*xz)/det,sz=(zy*xx-xy*xz)/det;
 if(Math.abs(sx)>.35||Math.abs(sz)>.35)return{active:false,coverage};let h=-Infinity,low=Infinity;for(let v of points){let t=v[1]-sx*v[0]-sz*v[2];h=Math.max(h,t);low=Math.min(low,t);}
 h+=.00045;return{active:true,coverage,sx,sz,h,residual:h-low,points:points.length};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14lClip,m14lArea,m14lPlan};
