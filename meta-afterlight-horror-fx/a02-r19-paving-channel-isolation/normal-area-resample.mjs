// Deterministic packed linear normal-vector 3:2 exact-area filter. No sharpening,
// renormalization, normal-strength adjustment, gamma change, or roughness fold.
// Compares a derived map with separately baked lower-resolution normal fields;
// this is not a universal replacement. Verify actual native near/far views first.
export function areaNormal3To2(input,width,height){
 if(!(input instanceof Uint8Array)||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<3||height<3||width%3||height%3||input.length!==4*width*height)throw new TypeError('RGBA8 dimensions must match and be multiples of three');
 const w=2*width/3,h=2*height/3,out=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++){
  const iy=3*Math.floor(y/2)+(y&1),wy=(y&1)?1:2,wy1=3-wy;
  for(let x=0;x<w;x++){
   const ix=3*Math.floor(x/2)+(x&1),wx=(x&1)?1:2,wx1=3-wx;
   for(let c=0;c<4;c++){
    const p=(iy*width+ix)*4+c,q=(y*w+x)*4+c;
    out[q]=Math.floor((input[p]*wx*wy+input[p+4]*wx1*wy+input[p+4*width]*wx*wy1+input[p+4*width+4]*wx1*wy1+4)/9);
   }
  }
 }
 return {data:out,width:w,height:h};
}
