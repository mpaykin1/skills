// Exact replay of captured q16 source vascular segments; no new texture sampling.
export function restoreVessels(input){
 if(input.length<12)throw Error('vessels truncated header');const h=new DataView(input.buffer,input.byteOffset,input.byteLength),n=h.getUint32(4,true),m=h.getUint32(8,true);
 if(h.getUint32(0,true)!==0x39315657||n<1||n>100000||m<2*n||m>4*n||m%2||input.length!==12+7*n+2*m)throw Error('vessels format');
 let offset=12;const id=input.subarray(offset,offset+n);offset+=n;
 const take=(count)=>{const p=offset;offset+=count*2;return i=>{if(i>=count)throw Error('vessels plane exhausted');return input[p+i]|(input[p+count+i]<<8)}};
 const ref=take(n),coord=take(m),rad=take(n),weight=take(n),unzig=x=>(x>>>1)^-(x&1),out=new Uint8Array(n*13),v=new DataView(out.buffer);
 let j=0,bx=0,by=0,r=0;
 const set=(i,x)=>{if(x<-32768||x>32767)throw Error('vessels int16 overflow');v.setInt16(i,x,true)};
 for(let i=0;i<n;i++){const k=id[i],f=ref(i),p=i*13;if(k>1||f>i)throw Error('vessels invalid source reference');let ax,ay,pr;
  if(f){const q=(i-f)*13;ax=v.getInt16(q+5,true);ay=v.getInt16(q+7,true);pr=v.getInt16(q+9,true)}
  else{ax=bx+unzig(coord(j++));ay=by+unzig(coord(j++));pr=r}
  bx=ax+unzig(coord(j++));by=ay+unzig(coord(j++));r=pr+unzig(rad(i));const pred=k?28507:Math.min(32767,Math.floor(((36864+45*r)*32767+51200)/102400)),w=pred+unzig(weight(i));out[p]=k;
  set(p+1,ax);set(p+3,ay);set(p+5,bx);set(p+7,by);set(p+9,r);set(p+11,w);
 }
 if(j!==m)throw Error('vessels coordinate count');return out;
}
