// Source-derived port of anomalyco/bloodshot MIT, pinned 7c64a94110ee9d2d0caf14271bce71fd6f809d46,
// src/geometry/mesh/sweep3d.blood: oval_at, oval_point, Mesh3D.sweep.
// Original copyright (c) 2026 Anomaly; LICENSE accompanies this port.
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a),unit=a=>{const l=length(a);return l>1e-12?mul(a,1/l):[0,0,0]};
export const section=(center,width,depth)=>({center,width,depth});
export function ovalAt(a,b,c,d,t){const u=1-t,f=t*t*(3-2*t),x=.5*t*u*u,y=-.5*t*t*u;
 const p=add(add(add(b.center,mul(sub(c.center,b.center),f)),mul(sub(c.center,a.center),x)),mul(sub(d.center,b.center),y));
 const w=b.width+(c.width-b.width)*f+x*(c.width-a.width)+y*(d.width-b.width),h=b.depth+(c.depth-b.depth)*f+x*(c.depth-a.depth)+y*(d.depth-b.depth);
 return section(p,Math.max(w,1e-6),Math.max(h,1e-6));}
export function ovalPoint(k,j,f){return ovalAt(k[Math.max(0,j-1)],k[j],k[j+1],k[Math.min(k.length-1,j+2)],f)}
export function sweep(knots,wide,sides,steps){
 if(!Number.isInteger(sides)||!Number.isInteger(steps)||knots.length<2||sides<3||sides>256||steps<1||steps>256)throw Error('invalid tessellation');
 if(wide.length!==3||!wide.every(Number.isFinite)||length(wide)<1e-9)throw Error('invalid broad axis');
 for(let i=0;i<knots.length;i++){let k=knots[i];if(k.center.length!==3||!k.center.every(Number.isFinite)||!Number.isFinite(k.width)||!Number.isFinite(k.depth)||k.width<=0||k.depth<=0)throw Error('invalid knot');if(i>0&&length(sub(k.center,knots[i-1].center))<1e-9)throw Error('equal adjacent knots')}
 const len=(knots.length-1)*steps,positions=[],normals=[],uvs=[],indices=[],frames=[],sine=[],cosine=[];
 for(let h=0;h<sides;h++){let a=2*Math.PI*h/sides;cosine.push(Math.cos(a));sine.push(Math.sin(a))}
 let across=unit(wide),first=across,last=across;
 for(let i=0;i<=len;i++){
  const j=Math.min(knots.length-2,Math.floor(i/steps)),u=(i-j*steps)/steps,s=ovalPoint(knots,j,u),lo=ovalPoint(knots,j,u-.003),hi=ovalPoint(knots,j,u+.003),axis=unit(sub(hi.center,lo.center));
  if(length(axis)<.5)throw Error('singular tangent');if(i===0)first=axis;last=axis;
  across=unit(sub(across,mul(axis,dot(axis,across))));
  if(length(across)<.5){const ref=Math.abs(axis[1])<.8?[0,1,0]:[1,0,0];across=unit(cross(axis,ref))}
  const depth=unit(cross(axis,across));frames.push({center:s.center,axis,across,depth,width:s.width,depthRadius:s.depth});
  for(let h=0;h<sides;h++){const x=cosine[h],y=sine[h];positions.push(add(add(s.center,mul(across,x*s.width)),mul(depth,y*s.depth)));normals.push(unit(add(mul(across,x/s.width),mul(depth,y/s.depth))));uvs.push([h/sides,i/len])}
 }
 for(let i=0;i<=len;i++){
  const lo=Math.max(0,i-1),hi=Math.min(len,i+1);
  for(let j=0;j<sides;j++){
   const a=i*sides+j,b=i*sides+(j+1)%sides,l=i*sides+(j+sides-1)%sides,along=sub(positions[hi*sides+j],positions[lo*sides+j]),n=unit(cross(sub(positions[b],positions[l]),along));
   if(dot(n,normals[a])>0)normals[a]=n;if(i===len)continue;
   indices.push(a,b,b+sides,a,b+sides,a+sides);
  }
 }
 const cap=positions.length;positions.push(knots[0].center,knots[knots.length-1].center);normals.push(mul(first,-1),last);uvs.push([.5,0],[.5,1]);
 for(let k=0;k<sides;k++){let a=k,b=(k+1)%sides;indices.push(cap,b,a,cap+1,a+len*sides,b+len*sides)}
 return {positions,normals,uvs,indices,frames,sides,steps};
}
// For actual game atlas, duplicate one UV seam without changing any geometry or face orientation.
export function splitUVSeam(g){let out={positions:g.positions.map(v=>[...v]),normals:g.normals.map(v=>[...v]),uvs:g.uvs.map(v=>[...v]),indices:g.indices.slice()};let rings=g.frames.length,s=g.sides,dup=[];
 for(let i=0;i<rings;i++){dup.push(out.positions.length);out.positions.push(out.positions[i*s].slice());out.normals.push(out.normals[i*s].slice());out.uvs.push([1,out.uvs[i*s][1]])}
 for(let i=0;i<rings-1;i++){let k=(i*s+s-1)*6;out.indices[k+1]=dup[i];out.indices[k+2]=dup[i+1];out.indices[k+4]=dup[i+1]}
 return out;
}
export {length,dot,sub,cross};
