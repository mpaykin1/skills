/* W34 exact numeric lexeme transport. No renderer/worker source modifications.
 * Input numbers are only encoded when native String(Number) is exact old source text.
 * Original complete runtime CRC and every existing W22 job CRC are retained. */
export function restoreW34Runtime(coded,jobs,runtimeCheck,crc32Bytes,proof={}){
 if(!(coded instanceof Uint8Array)||coded.length<16||!Array.isArray(jobs)||!Array.isArray(runtimeCheck))throw Error('W34 runtime shape');
 const view=new DataView(coded.buffer,coded.byteOffset,coded.byteLength),magic=view.getUint32(0,true),count=view.getUint32(4,true),total=view.getUint32(8,true),expectedCRC=view.getUint32(12,true);
 if(magic!==0x4e343357||count!==jobs.length+1||count>128||16+count*4>coded.length)throw Error('W34 runtime header');
 const sizes=jobs.map(j=>j[3]).concat(runtimeCheck[0]);if(sizes.some(n=>!Number.isSafeInteger(n)||n<0)||sizes.reduce((a,b)=>a+b,0)!==total||total>64000000)throw Error('W34 runtime lengths');
 const out=new Uint8Array(total);let src=16+count*4,dst=0,transformed=0,lexemes=0;
 function unplane(data,width,flag){
  const mode=flag>>4,stride=flag&15,n=data.length/width;if(!Number.isInteger(n)||mode>3||((mode<2)!==(stride===0))||(mode>=2&&(stride>12||stride>=n)))throw Error('W34 numeric predictor');
  if(mode===0)return data;
  const b=new Uint8Array(data.length);for(let j=0;j<width;j++)for(let i=0;i<n;i++)b[i*width+j]=data[j*n+i];
  if(mode>=2){const v=new DataView(b.buffer);if(width===4){for(let i=stride;i<n;i++){const a=v.getUint32(i*4,true),p=v.getUint32((i-stride)*4,true);v.setUint32(i*4,mode===2?(a^p)>>>0:(a+p)>>>0,true)}}else if(width===8){for(let i=stride;i<n;i++){const a=v.getBigUint64(i*8,true),p=v.getBigUint64((i-stride)*8,true);v.setBigUint64(i*8,mode===2?a^p:BigInt.asUintN(64,a+p),true)}}else throw Error('W34 numeric width')}
  return b;
 }
 function decode(block,want,start){
  if(block.length<23)throw Error('W34 numeric header');const v=new DataView(block.buffer,block.byteOffset,block.byteLength),n=v.getUint32(0,true),litN=v.getUint32(4,true),f32N=v.getUint32(8,true),f64N=v.getUint32(12,true),intN=v.getUint32(16,true);
  if(n!==want||f32N%4||f64N%8||intN%4||23+litN+f32N+f64N+intN!==block.length)throw Error('W34 numeric bounds');
  let p=23+litN;const lit=block.subarray(23,p),a=unplane(block.subarray(p,p+=f32N),4,block[20]),b=unplane(block.subarray(p,p+=f64N),8,block[21]),c=unplane(block.subarray(p,p+=intN),4,block[22]);const A=new DataView(a.buffer,a.byteOffset,a.byteLength),B=new DataView(b.buffer,b.byteOffset,b.byteLength),C=new DataView(c.buffer,c.byteOffset,c.byteLength);
  let x=0,y=0,z=0,i=0,o=start,last=0;
  for(;i<lit.length;i++){let tag=lit[i];if(tag>2)continue;let gap=i-last;if(o+gap>start+want)throw Error('W34 literal overflow');out.set(lit.subarray(last,i),o);o+=gap;let value;
   if(tag===0){if(x+4>a.length)throw Error('W34 float32 exhausted');value=A.getFloat32(x,true);x+=4;}
   else if(tag===1){if(y+8>b.length)throw Error('W34 float64 exhausted');value=B.getFloat64(y,true);y+=8;}
   else {if(z+4>c.length)throw Error('W34 int32 exhausted');value=C.getInt32(z,true);z+=4;}
   if(!Number.isFinite(value))throw Error('W34 nonfinite number');const token=String(value);if(token.length<1||token.length>32||o+token.length>start+want)throw Error('W34 token overflow');for(let k=0;k<token.length;k++)out[o++]=token.charCodeAt(k);last=i+1;lexemes++;
  }
  const gap=lit.length-last;if(o+gap!==start+want||x!==a.length||y!==b.length||z!==c.length)throw Error('W34 numeric inverse length');out.set(lit.subarray(last),o);
 }
 for(let i=0;i<count;i++){const entry=view.getUint32(16+i*4,true),flag=entry>>>31,n=entry&0x7fffffff,want=sizes[i];if(n>coded.length-src||(!flag&&n!==want))throw Error('W34 segment bounds');const b=coded.subarray(src,src+n);if(flag){decode(b,want,dst);transformed++}else out.set(b,dst);src+=n;dst+=want}
 if(src!==coded.length||dst!==total||crc32Bytes(out)!==expectedCRC)throw Error('W34 exact runtime integrity');
 proof.originalBytes=total;proof.transformedSegments=transformed;proof.lexemes=lexemes;proof.rawCRC=expectedCRC;return out;
}
