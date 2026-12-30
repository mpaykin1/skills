// Same periodic metric field and finite differences as the original material generator.
// Produces only height and normal, not high-resolution color or ORM.
export function bakeExactNormalOnly(wrapped,role,seed,size=768,L=1.42){
 if(!Number.isSafeInteger(size)||size<3||!(L>0)||!Number.isFinite(L)||typeof wrapped!=='function')throw Error('normal-only bake contract');
 const H=new Float32Array(size*size),M=new Uint8Array(4*size*size);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++)H[j*size+i]=wrapped(role,(i/(size-1)-.5)*L,(j/(size-1)-.5)*L,seed,L).h;
 const h=(i,j)=>H[((j+size-1)%(size-1))*size+(i+size-1)%(size-1)],step=L/(size-1);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  let dx=(h(i+1,j)-h(i-1,j))/(2*step),dy=(h(i,j+1)-h(i,j-1))/(2*step),z=1/Math.hypot(dx,dy,1),k=(j*size+i)*4;
  M[k]=Math.round((-.5*dx*z+.5)*255);M[k+1]=Math.round((-.5*dy*z+.5)*255);M[k+2]=Math.round((z*.5+.5)*255);M[k+3]=255;
 }
 return {normal:M,heightBytes:H.byteLength,normalBytes:M.byteLength};
}
