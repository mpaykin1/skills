// Original terrain-conforming ploughed snow drifts; no periodic tiled assets or thermal reaction.
const m14hHash=(i,j)=>{let x=Math.imul(i+173,0x9e3779b1)^Math.imul(j+29,0x85ebca6b);x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296;};
function m14hBank(seed,x,z,rx,rz,height,angle,ground){
 if(![seed,x,z,rx,rz,height,angle].every(Number.isFinite)||rx<=0||rz<=0||height<=0||typeof ground!=='function')throw Error('invalid drift');
 const N=12,points=[],colors=[],ix=[],radii=[],phase=m14hHash(seed,0)*Math.PI*2,side=Math.cos(angle),sin=Math.sin(angle);
 const add=(a,b,lift,tone)=>{let xx=x+a*side+b*sin,zz=z-a*sin+b*side,yy=ground(xx,zz);if(!Number.isFinite(yy))throw Error('invalid substrate');points.push([xx,yy+lift,zz]);let dirt=Math.max(0,Math.min(.8,tone));colors.push([1-.43*dirt,1-.47*dirt,1-.53*dirt]);};
 // Three actual rings: embedded irregular skirt, compacted breakup shoulder and high windward ridge.
 for(let ring=0;ring<3;ring++)for(let i=0;i<N;i++){let a=i*2*Math.PI/N,noise=m14hHash(seed,i+4),r=.84+.14*Math.sin(a*3+phase)+.08*Math.cos(a*5-phase)+.12*noise;radii[i]=r;
  let f=[1,.73,.31][ring],shift=[0,.08,.23][ring],bump=.86+.19*Math.cos(a+phase)+.16*Math.sin(a*2-phase)+.17*noise;
  let h=[-.026,height*(.28+.14*bump),height*(.72+.17*bump)][ring];
  // Dark compacted slush toward road-facing skirt, raised powdered edge and mottled old crust.
  let t=ring===0?.55+.20*noise:ring===1?.19+.36*noise:.035+.13*noise;
  add(rx*(f*r*Math.cos(a)+shift),rz*(f*r*Math.sin(a)-shift*.20),h,t);}
 const top=points.length;add(rx*.23,rz*.07,height,.04);const bottom=points.length;add(0,0,-.055,.75);
 for(let i=0;i<N;i++){let j=(i+1)%N;for(let k=0;k<2;k++){let a=k*N+i,b=k*N+j,c=(k+1)*N+i,d=(k+1)*N+j;ix.push(a,c,d,a,d,b);}ix.push(2*N+i,top,2*N+j,bottom,i,j);}
 return{points,colors,ix,radii};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14hHash,m14hBank};
