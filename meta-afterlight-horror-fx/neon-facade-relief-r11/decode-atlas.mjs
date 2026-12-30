// Original lossless median-predicted planar channel decoder; verify CRC before upload.
export function decodeFacadeAtlas(encoded,levels){
 const dst=new Uint8Array(encoded.length);let off=0;
 for(const q of levels){const w=q.w,h=q.h,plane=w*h;if(q.bytes!==plane*3||off+q.bytes>encoded.length)throw Error("facade level length");
 for(let c=0;c<3;c++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=off+(y*w+x)*3+c,L=x?dst[i-3]:0,U=y?dst[i-3*w]:0,UL=x&&y?dst[i-3*w-3]:0,p=Math.max(Math.min(L,U),Math.min(Math.max(L,U),L+U-UL));dst[i]=(encoded[off+c*plane+y*w+x]+p)&255;}
 off+=q.bytes;}
 if(off!==encoded.length)throw Error("facade total length");return dst;
}
