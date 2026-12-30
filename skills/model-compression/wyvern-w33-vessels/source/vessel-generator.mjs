// MIT Tailfin studio/wyvern/membrane.py, commit 833b2d31615fd254de7145fd4ff31af7df27b03f.
// BSD-3-Clause NumPy v2.3.5 PCG64 and ziggurat distributions / constants; notices included.
// Reconstruct only the actual authored vessel draw records, not new art.
const MASK64=(1n<<64n)-1n,MASK128=(1n<<128n)-1n,MULT=47026247687942121848144207491837523525n,NOR_R=3.6541528853610087963519472518,NOR_INV=.27366123732975827203338247596;
export function numpyNormalTables(data){
 if(data.byteLength!==6144)throw Error('vessel table length');const dv=new DataView(data.buffer,data.byteOffset,data.byteLength),k=[],w=[],f=[];
 for(let i=0;i<256;i++){k.push(dv.getBigUint64(i*8,true));w.push(dv.getFloat64(2048+i*8,true));f.push(dv.getFloat64(4096+i*8,true))}
 return {k,w,f}
}
export class RNG {
 constructor(state,inc,tab){this.s=BigInt(state);this.inc=BigInt(inc);this.tab=tab;this.cache=0;this.has=0;}
 next64(){this.s=(this.s*MULT+this.inc)&MASK128;const x=((this.s>>64n)^this.s)&MASK64,r=this.s>>122n;return ((x>>r)|(x<<((64n-r)&63n)))&MASK64}
 next32(){if(this.has){this.has=0;return this.cache}const x=this.next64();this.has=1;this.cache=Number(x>>32n);return Number(x&0xffffffffn)}
 rand(){return Number(this.next64()>>11n)/9007199254740992}
 uniform(low,high){return low+(high-low)*this.rand()}
 integer(low,high){const n=high-low;if(!Number.isInteger(n)||n<=0||n>=65536)throw Error('vessel integer range');if(n===1)return low;
  const threshold=(4294967296-n)%n;
  for(;;){const v=this.next32()*n,lo=v%4294967296;if(lo>=threshold)return low+Math.floor(v/4294967296)}
 }
 normal(){const {k,w,f}=this.tab;for(;;){let r=this.next64(),idx=Number(r&255n);r>>=8n;const sign=Number(r&1n),abs=(r>>1n)&0xfffffffffffffn;let x=Number(abs)*w[idx];if(sign)x=-x;if(abs<k[idx])return x;if(idx===0){for(;;){const xx=-NOR_INV*Math.log1p(-this.rand()),yy=-Math.log1p(-this.rand());if(yy+yy>xx*xx)return (abs>>8n)&1n?-(NOR_R+xx):NOR_R+xx}}else if((f[idx-1]-f[idx])*this.rand()+f[idx]<Math.exp(-.5*x*x))return x}}
}
function roundEven(x){const f=Math.floor(x),d=x-f;return d===.5?(f%2===0?f:f+1):Math.round(x)}
export function vesselRows(state,inc,tab,emit){
 const R=new RNG(state,inc,tab),size=896;
 const trace=(k,a,b,r,w)=>emit(k,roundEven(a[0]*16),roundEven(a[1]*16),roundEven(b[0]*16),roundEven(b[1]*16),roundEven(r*1024),roundEven(w*32767));
 function branch(point,heading,length,radius,depth){
  const count=Math.max(4,Math.trunc(length/8));let angle=heading,children=new Set();for(let i=0;i<depth*2;i++)children.add(R.integer(Math.max(1,Math.trunc(count*.22)),count));
  let side=R.integer(0,2)===0?-1:1;
  for(let i=0;i<count;i++){
   const fraction=1-i/count;angle+=R.normal()*.102-.15*(angle-heading);const step=length/count,end=[point[0]+step*Math.sin(angle),point[1]+step*Math.cos(angle)],thickness=radius*(.18+.82*fraction**.78);
   trace(0,point,end,thickness,Math.min(1,.36+.45*thickness)*Math.min(1,4*fraction));
   if(children.has(i)){side=-side;branch(end,angle+side*R.uniform(.38,.86),length*R.uniform(.19,.44)*fraction**.52,Math.max(.18,thickness*R.uniform(.35,.67)),depth-1)}
   point=end;
  }
 }
 for(const side of [-1,1])for(let i=0;i<8;i++){const y=.035+.11*i+R.uniform(-.04,.04),x=.5+side*.487,length=R.uniform(.22,.54)*(1-.26*y);branch([x*size,y*size],-side*R.uniform(.47,1.14),size*length,R.uniform(.0015,.0036)*size*(1-.45*y),i%3===1?3:2)}
 for(let i=0;i<22;i++){let p=[R.uniform(.045,.953)*size,R.uniform(.045,.953)*size];const a=R.uniform(-2.42,2.42),direction=[Math.sin(a),Math.cos(a)],width=R.uniform(.6,1.8),stride=R.uniform(2.5,11);
  for(let j=0;j<11;j++){const q=[p[0]+direction[0]*stride+R.normal()*1.54,p[1]+direction[1]*stride+R.normal()*1.54];trace(1,p,q,width*(.15+.85*Math.sin(.314*j)),.87);p=q}
 }
 return {state:R.s.toString(),inc:R.inc.toString(),has_uint32:R.has,uinteger:R.cache}
}
