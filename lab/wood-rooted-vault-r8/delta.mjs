export function decode(s,count,cols,min,max){
 if(!Number.isSafeInteger(count)||!Number.isSafeInteger(cols)||count<0||cols<=0||cols>16||!Number.isInteger(min)||!Number.isInteger(max)||min>max)throw Error('invalid layout');
 const raw=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),o=new Int32Array(count),p=new Int32Array(cols);let k=0;
 for(let i=0;i<count;i++){let x=0,j=0,b;do{if(k>=raw.length||j>21)throw Error('varint');b=raw[k++];x|=(b&127)<<j;j+=7}while(b&128);const c=i%cols,v=p[c]+((x>>>1)^-(x&1));if(v<min||v>max)throw Error('value');p[c]=o[i]=v}
 if(k!==raw.length)throw Error('trailing data');return o;
}
