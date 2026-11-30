// Predictive trend diagnostics, outside game runtime. Node standard library only.
import {readFileSync} from 'node:fs';
function analyze(input){
 const finite=x=>typeof x==="number"&&Number.isFinite(x),positive=x=>finite(x)&&x>0;
 const med=xs=>{const a=xs.slice().sort((x,y)=>x-y),n=a.length;return n%2?a[n>>1]:(a[n/2-1]+a[n/2])/2};
 const quant=(xs,q)=>{const a=xs.slice().sort((x,y)=>x-y);return a[Math.max(0,Math.ceil(q*a.length)-1)]};
 if(!input||!Array.isArray(input.metrics)||!input.metrics.length||input.metrics.length>32)throw Error("1..32 metrics required");
 const ids=new Set(),results=[];
 for(const m of input.metrics){
  if(!m||typeof m.id!=="string"||!m.id.trim()||ids.has(m.id)||typeof m.unit!=="string"||!m.unit.trim()||typeof m.scope!=="string"||!m.scope.trim())throw Error("invalid metric identity");
  ids.add(m.id);
  const b=m.baseline,s=m.samples,c=m.config;
  if(!Array.isArray(b)||!Array.isArray(s)||b.length<8||s.length<8||b.length>100000||s.length>100000){
   results.push({id:m.id,status:"UNVERIFIED",reason:"missing or out-of-range series"});continue;
  }
  const valid=a=>a.every((p,i)=>p&&finite(p.t)&&finite(p.v)&&(!i||p.t>a[i-1].t));
  if(!valid(b)||!valid(s))throw Error("invalid/nonmonotonic data: "+m.id);
  if(!c||!positive(c.noiseFloor)||!positive(c.alpha)||c.alpha>1||!positive(c.shiftSigma)||!positive(c.cusumK)||!positive(c.cusumH)||!Number.isSafeInteger(c.consecutive)||c.consecutive<2||c.consecutive>s.length||!positive(c.maxGapMs)||!positive(c.slopeLimitPerSecond)||!positive(c.maxSlopeWindowMs)||!Number.isSafeInteger(c.slopeWindow)||c.slopeWindow<4||c.slopeWindow>s.length||!["increase","decrease"].includes(c.direction)||c.hardLimit!==undefined&&!finite(c.hardLimit))throw Error("explicit calibrated configuration required: "+m.id);
  if([b,s].some(a=>a.some((p,i)=>i&&p.t-a[i-1].t>c.maxGapMs))){results.push({id:m.id,status:"UNVERIFIED",reason:"sample gap exceeds configured budget"});continue}
  const sign=c.direction==="increase"?1:-1,base=b.map(p=>p.v),vals=s.map(p=>p.v),center=med(base),sigma=Math.max(c.noiseFloor,1.4826*med(base.map(v=>Math.abs(v-center))));
  let ew=0,cu=0,run=0,first=null,maxCUSUM=0,maxEWMA=-Infinity,hard=0;
  for(const p of s){
   const z=sign*(p.v-center)/sigma;
   ew=c.alpha*z+(1-c.alpha)*ew;
   cu=Math.max(0,cu+z-c.cusumK);
   maxCUSUM=Math.max(maxCUSUM,cu);maxEWMA=Math.max(maxEWMA,ew);
   if(c.hardLimit!==undefined&&sign*(p.v-c.hardLimit)>0)hard++;
   run=ew>=c.shiftSigma?run+1:0;
   if(first===null&&(run>=c.consecutive||cu>=c.cusumH))first=p.t;
  }
  const a=s.slice(-c.slopeWindow),t0=a[0].t,tmean=a.reduce((n,p)=>n+(p.t-t0)/1000,0)/a.length,vmean=a.reduce((n,p)=>n+p.v,0)/a.length;
  let num=0,den=0;for(const p of a){const x=(p.t-t0)/1000-tmean;num+=x*(p.v-vmean);den+=x*x}
  const span=a.at(-1).t-t0,slope=den>0&&span<=c.maxSlopeWindowMs?num/den:null;
  const trend=slope!==null&&sign*slope>=c.slopeLimitPerSecond;
  if(![center,sigma,maxCUSUM,maxEWMA].every(finite)||slope!==null&&!finite(slope))throw Error("numeric overflow: "+m.id);
  results.push({id:m.id,unit:m.unit,scope:m.scope,status:hard||first!==null||trend?"INVESTIGATE":"NO_SIGNAL_OBSERVED",baselineMedian:center,baselineRobustScale:sigma,p50:med(vals),p95:quant(vals,.95),p99:quant(vals,.99),min:Math.min(...vals),max:Math.max(...vals),firstShiftAt:first,maxCUSUM,maxEWMA,slopePerSecond:slope,slopeWindowMs:span,trend,hardLimitViolations:hard});
 }
 return {status:results.some(r=>r.status==="INVESTIGATE")?"INVESTIGATE":results.some(r=>r.status==="UNVERIFIED")?"UNVERIFIED":"NO_SIGNAL_OBSERVED",results,limitation:"Observed sampled trends only; not proof of future freezes, root cause, thermal state, or game correctness."};
}
try { const path=process.argv[2]; if(!path) throw Error('usage: node predictive-trends.mjs observations.json'); console.log(JSON.stringify(analyze(JSON.parse(readFileSync(path,'utf8'))),null,2)); } catch(e){console.error(e.message);process.exitCode=2}
