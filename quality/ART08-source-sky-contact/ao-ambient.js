/* Bounded local sky-visibility bake, actual supplied support triangles only.
   Inspired by source directional visibility methods, not a direct VCT/GI implementation. */
function bakePillarSkyAO(sources,surface,normal,origin,{size=512,span=128,radius=2.5,rays=16}={}){
 if(!Array.isArray(sources)||size!==512||span!==128||radius!==2.5||rays!==16||!origin.every(Number.isFinite))throw Error('invalid local sky atlas');
 const data=new Uint8Array(size*size),stride=span/size,stats={sources:0,excluded:0,terrainSamples:0,holeSamples:0,rayTests:0,triangleTests:0,hits:0,nonzero:0,max:0,bytes:data.byteLength};
 const D=Array.from({length:rays},(_,i)=>{const u=(i+.5)/rays,r=Math.sqrt(u),a=i*Math.PI*(3-Math.sqrt(5));return [r*Math.cos(a),Math.sqrt(1-u),r*Math.sin(a)]});
 // Conservative slab broadphase; exact Moller triangle for accepted ray hit.
 function slab(o,d,lo,hi){let near=0,far=radius;for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-9){if(o[k]<lo[k]||o[k]>hi[k])return false;continue}let a=(lo[k]-o[k])/d[k],b=(hi[k]-o[k])/d[k];near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));if(far<near)return false}return far>=.015}
 function ray(o,d,t){stats.triangleTests++;let a=t[0],b=t[1],c=t[2],ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],fx=c[0]-a[0],fy=c[1]-a[1],fz=c[2]-a[2],px=d[1]*fz-d[2]*fy,py=d[2]*fx-d[0]*fz,pz=d[0]*fy-d[1]*fx,det=ex*px+ey*py+ez*pz;if(Math.abs(det)<1e-10)return radius;let x=o[0]-a[0],y=o[1]-a[1],z=o[2]-a[2],u=(x*px+y*py+z*pz)/det;if(u<0||u>1)return radius;let qx=y*ez-z*ey,qy=z*ex-x*ez,qz=x*ey-y*ex,v=(d[0]*qx+d[1]*qy+d[2]*qz)/det;if(v<0||u+v>1)return radius;let h=(fx*qx+fy*qy+fz*qz)/det;return h>.015&&h<radius?h:radius}
 for(const s of sources){if(s.status!=='GROUNDED'||!s.triangles?.length){stats.excluded++;continue}
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const t of s.triangles)for(const p of t)for(let j=0;j<3;j++){if(!Number.isFinite(p[j]))throw Error('nonfinite source');lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
  stats.sources++;let x0=Math.max(0,Math.floor((lo[0]-radius-origin[0])/stride)),x1=Math.min(size-1,Math.ceil((hi[0]+radius-origin[0])/stride)),z0=Math.max(0,Math.floor((lo[2]-radius-origin[1])/stride)),z1=Math.min(size-1,Math.ceil((hi[2]+radius-origin[1])/stride));
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const X=origin[0]+(x+.5)*stride,Z=origin[1]+(z+.5)*stride,Y=surface(X,Z);if(Y===null){stats.holeSamples++;continue}let N=normal(X,Z);if(!N||!N.every(Number.isFinite))throw Error('bad actual terrain normal');stats.terrainSamples++;
   // Local ground normal and cosine-weighted directions, actual geometry (no fake blob).
   const tangent=[N[1],-N[0],0],l=Math.hypot(...tangent);if(l<1e-9)continue;for(let i=0;i<3;i++)tangent[i]/=l;const bit=[N[1]*tangent[2]-N[2]*tangent[1],N[2]*tangent[0]-N[0]*tangent[2],N[0]*tangent[1]-N[1]*tangent[0]],o=[X+N[0]*.025,Y+N[1]*.025,Z+N[2]*.025];let occ=0;
   for(const q of D){let d=q.map((_,i)=>q[0]*tangent[i]+q[1]*N[i]+q[2]*bit[i]);stats.rayTests++;if(!slab(o,d,lo,hi))continue;let hit=radius;for(const tri of s.triangles)hit=Math.min(hit,ray(o,d,tri));if(hit<radius){stats.hits++;occ+=1-hit/radius}}
   const v=Math.round(255*Math.min(1,occ/rays)),k=z*size+x;data[k]=Math.max(data[k],v)
  }
 }
 for(const v of data){if(v)stats.nonzero++;stats.max=Math.max(stats.max,v)}return {data,stats,origin:[...origin],span,size};
}
