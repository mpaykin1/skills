// Source-authentic IEEE-754 Float32 bit delta and original signed phase matrices.
// No lossy conversion, exact finite source restored before PBD.
export function restorePositionBits(positions,bytes){
 const n=positions.length;if(n%3||bytes.length<n||bytes.length>5*n)throw Error('position ULP length');
 const words=new Uint32Array(positions.buffer,positions.byteOffset,n),count=n/3;let at=0;
 for(let c=0;c<3;c++)for(let i=0;i<count;i++){let u=0,shift=0,b;do{if(at>=bytes.length||shift>28)throw Error('position ULP truncated');b=bytes[at++];if(shift===28&&b>15)throw Error('position ULP overflow');u|=(b&127)<<shift;shift+=7}while(b&128);if(shift>7&&b===0)throw Error('position ULP noncanonical');let d=(u>>>1)^-(u&1);words[3*i+c]=(words[3*i+c]+d)>>>0}
 if(at!==bytes.length||positions.some(x=>!Number.isFinite(x)))throw Error('position ULP extent/nonfinite');return positions;
}
export function restorePoseBits(bytes,frames,joints){
 const n=frames*joints*16;if(!Number.isSafeInteger(n)||frames<1||joints<1||bytes.length!==n*4)throw Error('source pose byte length');const words=new Uint32Array(n);let at=0;
 for(let c=0;c<16;c++)for(let j=0;j<joints;j++)for(let t=0;t<frames;t++,at++)words[(t*joints+j)*16+c]=(bytes[at]|(bytes[n+at]<<8)|(bytes[2*n+at]<<16)|(bytes[3*n+at]<<24))>>>0;
 const out=new Float32Array(words.buffer);if(out.some(x=>!Number.isFinite(x)))throw Error('source pose nonfinite');return out;
}
