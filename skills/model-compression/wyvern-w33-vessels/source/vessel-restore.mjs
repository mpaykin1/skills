import {numpyNormalTables,vesselRows}from './vessel-generator.mjs';
const CRC=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?(i>>>1)^0xedb88320:i>>>1;return i});
export function crc(b){let c=-1;for(const x of b)c=(c>>>8)^CRC[(c^x)&255];return(c^-1)>>>0}
function fail(s){throw Error('WV33 '+s)}
const zig=x=>{if(!Number.isInteger(x)||x<-32768||x>32767)fail('predictor range');return ((x<<1)^(x>>31))&65535};
const key=(x,y)=>(x&65535)|((y&65535)<<16);
export function encodeWV19(records,count){
 if(records.byteLength!==count*13)fail('record length');const d=new DataView(records.buffer,records.byteOffset,records.byteLength),kinds=new Uint8Array(count),refs=new Uint16Array(count),depth=new Uint16Array(count),rad=new Uint16Array(count),coords=[],last=new Map();let px=0,py=0,pd=0;
 for(let i=0;i<count;i++){const at=i*13,k=d.getUint8(at),x=d.getInt16(at+1,true),y=d.getInt16(at+3,true),u=d.getInt16(at+5,true),v=d.getInt16(at+7,true),r=d.getInt16(at+9,true),w=d.getInt16(at+11,true);if(k>1)fail('record kind');
  const j=last.get(key(x,y));let ref=j===undefined?0:i-j,priorR=pd;if(ref>63)ref=0;kinds[i]=k;refs[i]=ref;
  if(ref){priorR=d.getInt16((i-ref)*13+9,true)}else{coords.push(zig(x-px),zig(y-py))}
  coords.push(zig(u-x),zig(v-y));depth[i]=zig(r-priorR);const prediction=k?28507:Math.min(32767,Math.floor(((36864+45*r)*32767+51200)/102400));rad[i]=zig(w-prediction);
  px=u;py=v;pd=r;last.set(key(u,v),i)
 }
 const out=new Uint8Array(12+count*7+coords.length*2),dv=new DataView(out.buffer);dv.setUint32(0,959534679,true);dv.setUint32(4,count,true);dv.setUint32(8,coords.length,true);out.set(kinds,12);let p=12+count;
 for(const v of [refs,coords,depth,rad]){for(let j=0;j<v.length;j++){out[p+j]=v[j]&255;out[p+v.length+j]=v[j]>>>8}p+=v.length*2}
 if(p!==out.length)fail('WV19 extent');return out;
}
export function restoreWV33(data,proof=null){
 if(data.byteLength<32)fail('short header');const d=new DataView(data.buffer,data.byteOffset,data.byteLength),magic=d.getUint32(0,true),panels=d.getUint32(4,true),count=d.getUint32(8,true),fix=d.getUint32(12,true),tb=d.getUint32(16,true),tc=d.getUint32(20,true),rc=d.getUint32(24,true),wc=d.getUint32(28,true);
 if(magic!==0x33335657||panels!==4||count!==10839||fix>128||tb!==6144||data.length!==32+panels*61+tb+fix*4)fail('header/range');
 const tableOffset=32+panels*61,table=data.subarray(tableOffset,tableOffset+tb);if(crc(table)!==tc)fail('table CRC');const tab=numpyNormalTables(table),out=new Uint8Array(count*13),o=new DataView(out.buffer);let at=32,n=0,states=[];
 const big=i=>d.getBigUint64(i,true)|(d.getBigUint64(i+8,true)<<64n);
 for(let i=0;i<panels;i++){const seed=d.getUint32(at,true),num=d.getUint32(at+4,true);if(seed!==[34,217,85,1095][i]||num!==[2696,2632,2808,2703][i])fail('panel seed/count');const init=big(at+8),inc=big(at+24),end=big(at+40),has=d.getUint8(at+56),cache=d.getUint32(at+57,true),prev=n;at+=61;
  const st=vesselRows(init,inc,tab,(k,...a)=>{if(n>=count||a.length!==6||k>1)fail('generated record extent');const i=n++*13;o.setUint8(i,k);for(let j=0;j<6;j++){if(!Number.isInteger(a[j])||a[j]<-32768||a[j]>32767)fail('generated int16');o.setInt16(i+1+j*2,a[j],true)}});
  if(n-prev!==num||st.state!==end.toString()||st.inc!==inc.toString()||st.has_uint32!==has||st.uinteger!==cache)fail('source RNG final state');states.push(st)
 }
 if(n!==count)fail('record count');at=tableOffset+tb;let prev=-1;
 for(let i=0;i<fix;i++){const row=d.getUint16(at,true),component=d.getUint8(at+2),delta=d.getInt8(at+3),key=row*6+component;at+=4;if(row>=count||component>=6||key<=prev||Math.abs(delta)!==1)fail('residual order/range');prev=key;const k=row*13+1+component*2,v=o.getInt16(k,true)+delta;if(v<-32768||v>32767)fail('residual overflow');o.setInt16(k,v,true)}
 if(crc(out)!==rc)fail('record CRC');const w=encodeWV19(out,count);if(crc(w)!==wc)fail('WV19 CRC');if(proof)Object.assign(proof,{count,fix,recordsCRC:rc,rawWV19CRC:wc,states});return w
}
export function rawZstd(data){
 if(data.length>=131072)fail('zstd raw extent');const dst=new Uint8Array(12+data.length),d=new DataView(dst.buffer);d.setUint32(0,0xfd2fb528,true);dst[4]=0xa0;d.setUint32(5,data.length,true);const h=(data.length<<3)|1;dst[9]=h&255;dst[10]=(h>>>8)&255;dst[11]=(h>>>16)&255;dst.set(data,12);return dst;
}
