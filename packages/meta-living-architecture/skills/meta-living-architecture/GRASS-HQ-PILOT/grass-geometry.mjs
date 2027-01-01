// Original authored twelve-blade geometry. Single compact shared indexed prototype.
// All actual root points stay at the source (0,0,0). Vary shape, yaw, lean, height, curve and width.
// UV.x carries blade identity, UV.y height fraction; UV.y=0 is immutable root.
export function buildGrassTuftHQ(T){
 const p=[],uv=[],idx=[];
 // yaw, height, tip lean, half-width, asymmetric crook (radians)
 const profiles=[[0.1087,0.5235,0.1382,0.0563,0.0722],[0.7288,0.5032,0.1836,0.0596,0.1253],[0.8227,0.3793,0.1866,0.0389,0.292],[1.4115,0.4649,0.1586,0.0501,0.2508],[1.9719,0.3738,0.1989,0.0533,-0.0221],[2.701,0.5224,0.1911,0.0567,-0.0686],[3.0363,0.4256,0.1442,0.0431,-0.1302],[3.7596,0.5301,0.2216,0.0522,-0.2192],[3.9897,0.5152,0.158,0.047,0.0626],[4.5722,0.4684,0.1316,0.0545,0.0289],[5.179,0.5144,0.1591,0.0562,0.2983],[5.979,0.4816,0.1832,0.0588,-0.0501]];
 for(let j=0;j<profiles.length;j++){
  const [yaw,h,lean,width,crook]=profiles[j],start=p.length/3;
  const add=(t,w)=>{const a=yaw+crook*t,rad=lean*t*t,side=w+Math.sin(t*2.6+j*.9)*(.012*t);
   p.push(Math.cos(a)*rad-Math.sin(a)*side,h*t,Math.sin(a)*rad+Math.cos(a)*side);uv.push(j/(profiles.length-1),t);};
  add(0,0);
  for(const [t,shape] of [[.22,.76],[.51,1],[.79,.65]]){add(t,-width*shape);add(t,width*shape*.87);}
  add(1,0);
  idx.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4,start+3,start+5,start+4,start+4,start+5,start+6,start+5,start+7,start+6);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}

// CPU reference for the actual shader. All roots (position=0, UV.y=0) stay exact.
export function grassDisplacement(p,uv,t,seed,hq=true){
 const [u,v]=uv,age=.78+.22*(.5+.5*Math.sin(t*.63+seed)),shape=hq?1+.10*Math.sin(seed*.79+u*17.1):1,spread=hq?1+.08*Math.cos(seed*1.27+u*12.4):1,s=.033*v*v;
 return [p[0]*age*spread+s*Math.sin(t*1.72+seed+u*6),p[1]*age*shape,p[2]*age*spread+s*.65*Math.cos(t*1.47+seed+u*6)];
}
