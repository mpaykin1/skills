export function interleaveFacadeAO(rgb,ao){
 if(rgb.length!==3*ao.length)throw Error('facade cavity interleave length');const r=new Uint8Array(4*ao.length);
 for(let i=0;i<ao.length;i++){r[4*i]=rgb[3*i];r[4*i+1]=rgb[3*i+1];r[4*i+2]=rgb[3*i+2];r[4*i+3]=ao[i];}
 return r;
}
