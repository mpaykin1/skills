// Exact source-compatible compression of existing W15 corrective fields.
// No new solver, no new poses, no change to original lattice, arrays or source order.
// The captured native source grid identifies prediction neighbors; adaptive local/cross-field
// predictors and interleaved split-low residual representation preserve all signed values.
import{decodeSourceMap,reader,unzig}from'../w13m/morph_predict.mjs';
function sourceOrder(spec,partial,fbBytes){
 const f=decodeSourceMap(fbBytes,spec.fallbackCount,spec.sourceVertices),map=partial.slice();let z=0;
 for(let i=0;i<map.length;i++){if(map[i]===0xffffffff){if(z>=f.length)throw Error('W16 fallback count');map[i]=f[z++]}else if(map[i]>=spec.sourceVertices)throw Error('W16 invalid source map')}
 if(z!==f.length)throw Error('W16 unused source fallback');
 const first=new Int32Array(spec.sourceVertices),width=new Int32Array(spec.sourceVertices),panel=new Uint8Array(spec.sourceVertices);
 for(let p=0;p<spec.records.length;p++){const r=spec.records[p],w=r.n+1;if(!Number.isInteger(r.start)||!Number.isInteger(r.m)||!Number.isInteger(r.n)||r.start<0||w<2||r.m<1||r.start+(r.m+1)*w>spec.sourceVertices)throw Error('W16 source grid range');for(let i=0;i<=r.m;i++)for(let j=0;j<w;j++){const k=r.start+i*w+j;if(width[k])throw Error('W16 source grid overlap');first[k]=r.start+i*w;width[k]=w;panel[k]=p}}
 if(width.some(x=>!x))throw Error('W16 uncovered source grid');
 const order=Uint32Array.from(Array.from({length:map.length},(_,i)=>i).sort((a,b)=>map[a]-map[b]||a-b)),n=order.length,seen=new Int32Array(spec.sourceVertices).fill(-1),ix=Array.from({length:7},()=>new Int32Array(n).fill(-1)),pid=new Uint8Array(n);
 for(let i=0;i<n;i++){const k=map[order[i]],f=first[k],w=width[k];pid[i]=panel[k];ix[0][i]=seen[k];if(k-1>=f)ix[1][i]=seen[k-1];if(k-w>=0&&width[k-w]===w&&first[k-w]===f-w)ix[2][i]=seen[k-w];if(ix[1][i]>=0&&ix[2][i]>=0&&k-w-1>=0)ix[3][i]=seen[k-w-1];if(k-2>=f)ix[4][i]=seen[k-2];if(k-2*w>=0&&width[k-2*w]===w&&first[k-2*w]===f-2*w)ix[5][i]=seen[k-2*w];for(let j=2;j<=4;j++)if(k-j>=f&&seen[k-j]>=0){ix[6][i]=seen[k-j];break}seen[k]=i}
 return {order,ix,pid};
}
function predict(d,i,mode,ix,pid=null,vals=null,base=0,r=-1,shift=0,sgn=1,n=0){
 const get=j=>pid&&pid[j]!==pid[i]?vals[base+j]-(r<0?0:Math.round(sgn*vals[r*n+j]*2**shift)):d[j];
 const dup=ix[0][i];if(dup>=0)return get(dup);const li=ix[1][i],ui=ix[2][i],gi=ix[3][i],l2=ix[4][i],u2=ix[5][i],ni=ix[6][i],l=li>=0?get(li):0,u=ui>=0?get(ui):0,g=gi>=0?get(gi):0;
 if(gi>=0){const grad=l+u-g;switch(mode){
 case 0:return grad;
 case 1:return Math.max(Math.min(l,u),Math.min(Math.max(l,u),grad));
 case 2:{const dl=Math.abs(grad-l),du=Math.abs(grad-u),dg=Math.abs(grad-g);return dl<=du&&dl<=dg?l:du<=dg?u:g}
 case 3:return l2>=0?2*l-get(l2):grad;
 case 4:return u2>=0?2*u-get(u2):grad;
 case 5:return Math.round((l+u)/2);
 case 6:return l;
 case 7:return u;
 default:throw Error('W16 bad mode');
 }}
 if(li>=0&&ui>=0)return Math.round((l+u)/2);if(li>=0)return l;if(ui>=0)return u;if(ni>=0)return get(ni);return 0;
}
export function decodeMorph16(raw,spec,partial){
 if(spec.sourceVertices!==70982||spec.count!==partial.length||spec.count<1||spec.count>80000||spec.fields.length!==12||spec.records.length!==12||spec.fallbackCount<0||spec.fallbackCount>partial.length||spec.predictors?.length!==36)throw Error('W16 invalid source descriptor');
 const panelMode=spec.format==='W16-panel-cross-reference-lattice-splitlow';if(!panelMode&&spec.format!=='W16-cross-reference-lattice-splitlow')throw Error('W16 unknown recipe format');
 const n=spec.count,fbLen=spec.fallbackMapLength,lowLen=n*36;if(!Number.isInteger(fbLen)||fbLen<0||fbLen+lowLen>raw.length)throw Error('W16 truncated residual low lane');
 const {order,ix,pid}=sourceOrder(spec,partial,raw.subarray(0,fbLen)),lo=raw.subarray(fbLen,fbLen+lowLen),hi=reader(raw.subarray(fbLen+lowLen)),res=new Uint32Array(n*36),vals=new Int32Array(res.buffer);let at=0;
 for(let i=0;i<n;i++)for(let c=0;c<36;c++){const b=lo[at++];let z=b&127;if(b&128){const h=hi.read();if(!h||h>0x1ffffff)throw Error('W16 high residual range');z=(z|(h<<7))>>>0}res[c*n+i]=z}
 if(hi.at()!==raw.length-fbLen-lowLen)throw Error('W16 unused high residual');
 const arrays=Array.from({length:12},()=>new Float32Array(n*3)),d=new Int32Array(n);
 for(let f=0;f<12;f++){const q=spec.fields[f];if(q.target!==Math.floor(f/2)||q.kind!==(f%2?'NORMAL':'POSITION')||q.ex?.length!==3||q.ex.some(e=>!Number.isInteger(e)||e< -35||e>0))throw Error('W16 foreign field metadata');
  for(let c=0;c<3;c++){const channel=f*3+c,base=channel*n,quant=2**q.ex[c],choices=panelMode?spec.predictors[channel]:[spec.predictors[channel]];
   if(choices.length!==(panelMode?spec.records.length:1))throw Error('W16 predictor count');for(const x of choices){if(!Array.isArray(x)||x.length!==4)throw Error('W16 predictor shape');const [r,shift,sgn,mode]=x;if(!Number.isInteger(r)||r< -1||r>=channel||(r>=0&&r%6!==channel%6)||!Number.isInteger(shift)||shift< -16||shift>16||![1,-1].includes(sgn)||!Number.isInteger(mode)||mode<0||mode>7)throw Error('W16 predictor reference')}
   for(let i=0;i<n;i++){const [r,shift,sgn,mode]=choices[panelMode?pid[i]:0],prior=r<0?0:Math.round(sgn*vals[r*n+i]*2**shift),x=predict(d,i,mode,ix,panelMode?pid:null,vals,base,r,shift,sgn,n)+unzig(res[base+i]),y=x+prior;if(x< -2147483648||x>2147483647||y< -2147483648||y>2147483647)throw Error('W16 exact residual overflow');d[i]=x;vals[base+i]=y;arrays[f][order[i]*3+c]=Math.fround(y*quant)}
  }
 }
 return arrays;
}
