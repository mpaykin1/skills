// Original two-sided closed elliptical clay shell. Continuous wrapping through 360°,
// or capped partial segment, with nonuniform profiles, hand-compressed surface and rims.
export function radialShell(THREE,noise,{rx,rz,height,thickness=.075,flare=.20,tilt=0,angleStart=-Math.PI,arc=Math.PI*2,seed=0,n=72,rows=10,sculpt=.026,centerX=0,centerZ=0}){
 const closed=Math.abs(arc-Math.PI*2)<1e-8,cols=closed?n:n+1,N=cols*(rows+1),P=[],I=[];
 const t=(i,j,s)=>s*N+j*cols+(closed?(i%cols+cols)%cols:i);
 for(let side=0;side<2;side++)for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
  const v=j/rows,a=angleStart+arc*i/n,c=Math.cos(a),sn=Math.sin(a),hand=noise(c*2.7+seed,sn*2.7,v*2.3+seed*.29);
  const detail=noise(c*7+seed,sn*7+seed*.17,v*4);
  const front=(1+c)/2,lip=Math.exp(-v*19)*.07+Math.exp(-(1-v)*19)*.02;
  const bulge=.97+flare*Math.sin(Math.PI*v)+lip+.12*(v-.5)+.016*Math.sin(a*3+seed)+.010*Math.sin(a*5-seed*.4);
  const serr=(.019*Math.sin(a*3+seed)+.010*Math.sin(a*7-seed*.3)+.005*Math.sin(a*11+.5*seed))*(.55+.45*(1-v));
  const rxx=rx*bulge+sculpt*(hand+.19*detail)-(side?thickness:0),rzz=rz*bulge+sculpt*(hand+.19*detail)-(side?thickness:0);
  P.push(centerX+rxx*sn, height*(v-.5)+serr+tilt*sn+.006*detail,centerZ+rzz*c+sculpt*.25*hand);
 }
 function face(a,b,c,d,reverse=false){if(reverse)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d);}
 for(let s=0;s<2;s++)for(let j=0;j<rows;j++)for(let i=0;i<n;i++)face(t(i,j,s),t(i+1,j,s),t(i+1,j+1,s),t(i,j+1,s),s===1);
 for(let i=0;i<n;i++){face(t(i,0,0),t(i,0,1),t(i+1,0,1),t(i+1,0,0));face(t(i,rows,0),t(i+1,rows,0),t(i+1,rows,1),t(i,rows,1));}
 if(!closed){for(let j=0;j<rows;j++){face(t(0,j,0),t(0,j+1,0),t(0,j+1,1),t(0,j,1));face(t(n,j,0),t(n,j,1),t(n,j+1,1),t(n,j+1,0));}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingBox();return g;
}
