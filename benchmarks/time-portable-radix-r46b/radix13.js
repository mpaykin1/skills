function unpack125x13(s,n){
 const A=new Int16Array(128);A.fill(-1);for(let i=0,j=0;i<128;i++)if(i!==0&&i!==13&&i!==60)A[i]=j++;
 if(!Number.isSafeInteger(n)||n<0||s.length!==Math.ceil(n/13)*15)throw Error('sourcepack parser byte count');
 const o=new Uint8Array(Math.ceil(n/13)*13),B=1953125,Q=4294967296;
 for(let i=0,k=0;i<s.length;i+=15,k+=13){
  let lo=0,mid=0,top=0,hi=0;
  for(let j=0;j<15;j+=3){let c0=s.charCodeAt(i+j),c1=s.charCodeAt(i+j+1),c2=s.charCodeAt(i+j+2);let a=c0<128?A[c0]:-1,b=c1<128?A[c1]:-1,c=c2<128?A[c2]:-1;if(a<0||b<0||c<0)throw Error('sourcepack parser code');const d=(a*125+b)*125+c;
   let v=lo*B+d,carry=Math.floor(v/Q);lo=v>>>0;
   v=mid*B+carry;carry=Math.floor(v/Q);mid=v>>>0;
   v=top*B+carry;carry=Math.floor(v/Q);top=v>>>0;
   hi=hi*B+carry;
  }
  if(hi>255)throw Error('sourcepack digit overflow');o[k]=hi;
  o[k+1]=top>>>24;o[k+2]=top>>>16;o[k+3]=top>>>8;o[k+4]=top;
  o[k+5]=mid>>>24;o[k+6]=mid>>>16;o[k+7]=mid>>>8;o[k+8]=mid;
  o[k+9]=lo>>>24;o[k+10]=lo>>>16;o[k+11]=lo>>>8;o[k+12]=lo;
 }
 for(let k=n;k<o.length;k++)if(o[k]!==0)throw Error('sourcepack padding');
 return o.subarray(0,n);
}
