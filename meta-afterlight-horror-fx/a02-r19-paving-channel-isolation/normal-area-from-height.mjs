// Streaming equivalent of finite-difference RGB8 normal encode, then exact 3:2 area filter.
// Tiled square height in metres, includes duplicated first/last edge as in source procedure.
// Do not apply to non-periodic heightfields until boundary semantics are explicitly selected.
export function heightToAreaNormal3To2(height,size,extent){
 if(!(height instanceof Float32Array)||!Number.isSafeInteger(size)||size<3||size%3||height.length!==size*size||!(extent>0)||!Number.isFinite(extent))throw TypeError('periodic square Float32 field, dimension multiple of three and positive extent required');
 const width=size*2/3,out=new Uint8Array(width*width*4),rows=Array.from({length:3},()=>new Uint8Array(size*4)),period=size-1,step=extent/period;
 const sample=(i,j)=>height[((j+period)%period)*size+(i+period)%period];
 let row=(j,r)=>{for(let i=0;i<size;i++){
  let dx=(sample(i+1,j)-sample(i-1,j))/(2*step),dy=(sample(i,j+1)-sample(i,j-1))/(2*step),z=1/Math.hypot(dx,dy,1);
  r[4*i]=Math.round((-.5*dx*z+.5)*255);r[4*i+1]=Math.round((-.5*dy*z+.5)*255);r[4*i+2]=Math.round((z*.5+.5)*255);r[4*i+3]=255;
 }};
 for(let j=0;j<size;j+=3){
  for(let k=0;k<3;k++)row(j+k,rows[k]);
  for(let y=0;y<2;y++)for(let x=0;x<width;x++){
   let ix=3*Math.floor(x/2)+(x&1),wx=x&1?1:2,wy=y?1:2; ix*=4;let o=((j*2/3+y)*width+x)*4;
   for(let c=0;c<4;c++)out[o+c]=Math.floor((rows[y][ix+c]*wx*wy+rows[y][ix+4+c]*(3-wx)*wy+rows[y+1][ix+c]*wx*(3-wy)+rows[y+1][ix+4+c]*(3-wx)*(3-wy)+4)/9)
  }
 }
 return {data:out,width,height:width,temporaryNormalRowBytes:rows.reduce((s,r)=>s+r.length,0)};
}
