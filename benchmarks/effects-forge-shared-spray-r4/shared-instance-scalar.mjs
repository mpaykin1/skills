// Audit/build helper, not required per render frame when producer guarantees same scalar.
// Float32 bit patterns matter (including signed zero); no lossy conversion.
export function factorSharedScalar(input,count,stride,lane){
 if(!(input instanceof Float32Array)||!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(stride)||stride<2||!Number.isSafeInteger(lane)||lane<0||lane>=stride||count>Math.floor(input.length/stride))return null;
 const words=new Uint32Array(input.buffer,input.byteOffset,input.length),word=words[lane];
 if(!Number.isFinite(input[lane]))return null;
 for(let i=1;i<count;i++)if(words[i*stride+lane]!==word)return null;
 const compact=new Float32Array(count*(stride-1)),dst=new Uint32Array(compact.buffer);
 for(let i=0,j=0;i<count;i++)for(let k=0;k<stride;k++)if(k!==lane)dst[j++]=words[i*stride+k];
 return {compact,shared:input[lane],word,count,stride,lane,savedFloats:count};
}
export function expandSharedScalar(x){
 const a=new Float32Array(x.count*x.stride),src=new Uint32Array(x.compact.buffer,x.compact.byteOffset,x.compact.length),dst=new Uint32Array(a.buffer);
 for(let i=0,j=0;i<x.count;i++)for(let k=0;k<x.stride;k++)dst[i*x.stride+k]=k===x.lane?x.word:src[j++];
 return a;
}
