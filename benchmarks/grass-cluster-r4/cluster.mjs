// Original compound tuft. Independent offset roots, 16 diverse strips and tapered tips.
// Source root corrections are supplied per actual instance, never synthesized by the shader.
function buildGrassClusterHQ(T){
 const p=[],uv=[],offset=[],ix=[],roots=[];
 const profiles=[];
 for(let j=0;j<16;j++){
  const yaw=j*2.39996323+.21*Math.sin(j*1.31),rad=.045+.092*(.5+.5*Math.sin(j*2.17+.3)),h=.40+.22*(.5+.5*Math.sin(j*.93+1.1)),lean=.075+.125*(.5+.5*Math.cos(j*1.77)),w=.029+.019*(.5+.5*Math.cos(j*2.39+.7)),crook=.33*Math.sin(j*1.39);
  profiles.push([yaw,rad,h,lean,w,crook]);
 }
 for(let j=0;j<profiles.length;j++){
  const [yaw,rad,h,lean,width,crook]=profiles[j],rx=Math.cos(yaw)*rad,rz=Math.sin(yaw)*rad,start=p.length/3;roots.push([rx,rz]);
  function add(t,w){const a=yaw+crook*t,run=lean*t*t,side=w+.007*Math.sin(j+t*3)*t; p.push(rx+Math.cos(a)*run-Math.sin(a)*side,h*t,rz+Math.sin(a)*run+Math.cos(a)*side);uv.push(j/15,t);offset.push(rx,rz)}
  add(0,0);
  for(const [t,shape] of [[.19,.82],[.43,1],[.70,.65],[.89,.30]]){add(t,-width*shape);add(t,width*shape*(.84+.11*Math.sin(j)));}
  add(1,0);
  ix.push(start,start+1,start+2);
  for(let k=1;k<7;k+=2)ix.push(start+k,start+k+2,start+k+1,start+k+1,start+k+2,start+k+3);
  ix.push(start+7,start+9,start+8);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('agRoot',new T.Float32BufferAttribute(offset,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();g.userData.roots=roots;return g;
}
export {buildGrassClusterHQ};
export function sourceRootHeights(T,geometry,matrix,sample){
 const out=new Float32Array(16),v=new T.Vector3(),scale=matrix.elements[5],y=matrix.elements[13];
 const e=matrix.elements;if(!e.every(Number.isFinite)||!Number.isFinite(scale)||scale<=0||geometry.userData.roots.length!==16||Math.max(Math.abs(e[1]),Math.abs(e[4]),Math.abs(e[6]),Math.abs(e[9]),Math.abs(e[3]),Math.abs(e[7]),Math.abs(e[11]),Math.abs(e[15]-1),Math.abs(Math.hypot(e[0],e[2])-scale),Math.abs(Math.hypot(e[8],e[10])-scale),Math.abs(e[0]*e[8]+e[2]*e[10]))>1e-5)throw Error('upright uniform source instance required');
 for(let k=0;k<16;k++){let [x,z]=geometry.userData.roots[k];v.set(Math.fround(x),0,Math.fround(z)).applyMatrix4(matrix);const h=sample(v.x,v.z);if(!Number.isFinite(h))throw Error('missing source footing');out[k]=(h-y)/scale}
 return out;
}
export function clusterDisplacement(p,uv,root,heights,t,ds){
 if(heights.length!==16||!Number.isFinite(t)||!Number.isFinite(ds))throw Error('invalid root profile');
 const [u,v]=uv,[rx,rz]=root,j=Math.round(u*15),age=.78+.22*(.5+.5*Math.sin(t*.63+ds)),sw=.033*v*v;
 return [(p[0]-rx)*age*(1+.08*Math.cos(ds*1.27+u*12.4))+sw*Math.sin(t*1.72+ds+u*6)+rx,p[1]*age*(1+.10*Math.sin(ds*.79+u*17.1))+heights[j],(p[2]-rz)*age*(1+.08*Math.cos(ds*1.27+u*12.4))+sw*.65*Math.cos(t*1.47+ds+u*6)+rz];
}
// Conservative local envelope: age in [.78,1], actual per-instance shape, independent full wind intervals.
// The convex norm maximum over its affine mapped AABB occurs at a corner.
export function clusterEnvelopeCorners(p,uv,root,heights,ds){
 const [u,v]=uv,[rx,rz]=root,j=Math.round(u*15),sx=1+.08*Math.cos(ds*1.27+u*12.4),sy=1+.10*Math.sin(ds*.79+u*17.1),w=.033*v*v;
 const order=(a,b)=>[Math.min(a,b),Math.max(a,b)],x=order((p[0]-rx)*.78*sx,(p[0]-rx)*sx),y=order(p[1]*.78*sy,p[1]*sy),z=order((p[2]-rz)*.78*sx,(p[2]-rz)*sx);
 x[0]+=rx-w;x[1]+=rx+w;y[0]+=heights[j];y[1]+=heights[j];z[0]+=rz-w*.65;z[1]+=rz+w*.65;
 return x.flatMap(a=>y.flatMap(b=>z.map(c=>[a,b,c])));
}
