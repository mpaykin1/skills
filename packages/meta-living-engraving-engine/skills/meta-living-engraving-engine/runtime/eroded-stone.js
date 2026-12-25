// Original deterministic stratified weathering; pure geometry, no imported asset.
(function(g){
'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function hash(n){let x=Math.sin(n*127.1+311.7)*43758.5453123;return x-Math.floor(x)}
function noise(x,z,s){let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let a=hash(i*337+j*149+s*731),b=hash((i+1)*337+j*149+s*731),c=hash(i*337+(j+1)*149+s*731),d=hash((i+1)*337+(j+1)*149+s*731);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v}
function height(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))throw Error('nonfinite terrain');
 const base=-1.2+.56*Math.sin(x*.42)+.37*Math.cos(z*.47)+.17*Math.sin(x*.98+z*.65);
 // Do not raise the original ground envelope near the architectural footprint.
 const abbey=clamp((Math.hypot(x,z)-3.8)/2.8,0,1);
 const arcade=clamp((Math.max(Math.abs(x+6)-6,Math.abs(z-4.6)-1.7))/2,0,1);
 const beacon=clamp((Math.hypot(x-7,z+4)-1.4)/2,0,1);
 const mask=abbey*arcade*beacon;
 const warp=(noise(x*.17,z*.18,7)-.5)*2.0;
 const channel=Math.pow(1-Math.abs(2*noise(x*.29+warp,z*.23-warp,13)-1),7);
 const ridge=(noise(x*.48+warp,z*.39,31)-.5)*.28;
 const micro=(noise(x*1.4,z*1.25,29)-.5)*.16;
 return base+mask*(ridge+micro-.30*channel);
}
function build(T,seed,r,high=false){
 if(!Number.isInteger(seed)||!Number.isFinite(r)||r<.12||r>3||typeof high!=='boolean')throw Error('invalid rock specification');
 const pos=[],uv=[],idx=[],N=high?44:20,M=high?27:13;
 const stretch=.82+hash(seed+2)*.48,depth=.70+hash(seed+9)*.43,h=.54+hash(seed+17)*.60;
 const theta0=hash(seed+31)*TAU,tilt=(hash(seed+51)-.5)*.40;
 const strata=5+Math.floor(hash(seed+87)*4),fractures=2+Math.floor(hash(seed+91)*3);
 // Closed radial shell with one unique vertex at either pole. Angular perturbations
 // and erosion layer ledges remain the same function at both detail profiles.
 function vertex(theta,phi){
  const s=Math.sin(phi),v=Math.cos(phi),u=Math.cos(theta),w=Math.sin(theta);
  let field=noise((u*s+1)*2.6+seed*.17,(w*s+v)*2.5,seed+4);
  let low=.86+.20*Math.cos(theta*3+theta0+v*.9)+.10*Math.cos(theta*5-theta0*2-v*2);
  let lam=v*strata+.46*Math.sin(theta+theta0)*s+.18*Math.sin(theta*2+v);
  let step=Math.floor(lam),f=lam-step;
  let band=-.095*Math.exp(-Math.pow((f-.13)/.14,2))+.055*Math.exp(-Math.pow((f-.6)/.25,2));
  let crack=0;
  for(let k=0;k<fractures;k++){let a=TAU*hash(seed*101+k*17),d=Math.abs(Math.sin((theta-a+.27*v)*.5));crack+=.08*Math.exp(-d*d/.0018)*s}
  let grain=noise((u*s+1)*9.1+seed*.37,(w*s+v)*8.3,seed+79);
  let planar=.11*Math.abs(Math.cos(theta*3+theta0+.35*v))-.07;
  let coarse=clamp(low+band*1.22-crack+planar+.23*(field-.5)+.065*(grain-.5),.49,1.35);
  let radius=r*coarse*s;
  // Tilt the strata and make a broad, uneven upper mass.
  let x=radius*u*stretch,z=radius*w*depth,y=(v*h+.10*s*Math.sin(theta*2+theta0)+tilt*radius/r*u)*r;
  pos.push(x,y,z);uv.push(theta/TAU,phi/Math.PI);
 }
 vertex(0,0);
 for(let j=1;j<M;j++)for(let i=0;i<N;i++)vertex(TAU*i/N,Math.PI*j/M);
 const bottom=pos.length/3;vertex(0,Math.PI);
 // winding outward for standard x=cos(theta),z=sin(theta)
 for(let i=0;i<N;i++)idx.push(0,1+(i+1)%N,1+i);
 for(let j=0;j<M-2;j++)for(let i=0;i<N;i++){let a=1+j*N+i,b=1+j*N+(i+1)%N,c=a+N,d=b+N;idx.push(a,b,c,b,d,c)}
 for(let i=0;i<N;i++)idx.push(bottom,1+(M-2)*N+i,1+(M-2)*N+(i+1)%N);
 let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere();
 return {geometry:geom,stats:{seed,r,high,strata,fractures,vertices:pos.length/3,triangles:idx.length/3}};
}
g.METAErodedStone=Object.freeze({build,height});
})(globalThis);
