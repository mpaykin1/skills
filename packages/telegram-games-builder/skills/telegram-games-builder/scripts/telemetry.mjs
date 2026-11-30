import {SpanStatusCode} from '@opentelemetry/api';
import {BasicTracerProvider} from '@opentelemetry/sdk-trace-base';
const operations=['telegram.send','save.sync','plan.route'];
const outcomes=['ok','error','rate_limited','rejected','retained','synced','stale','busy','empty','work','blocked','local_complete'];
// Local bounded metrics only. No global registration, exporter, collector or user data.
export function createDiagnostics(){
 const totals=new Map(),recent=[];let closed=false;
 const processor={onStart(){},onEnd(span){
  const operation=span.name,outcome=span.attributes['meta.outcome'];
  if(!operations.includes(operation)||!outcomes.includes(outcome))return;
  const ms=span.duration[0]*1000+span.duration[1]/1e6;
  const key=operation+':'+outcome,prev=totals.get(key)||{operation,outcome,count:0,totalMs:0,maxMs:0};
  prev.count++;prev.totalMs+=ms;prev.maxMs=Math.max(prev.maxMs,ms);totals.set(key,prev);
  recent.push({operation,outcome,durationMs:ms,status:span.status.code});if(recent.length>32)recent.shift();
 },forceFlush:async()=>{},shutdown:async()=>{}};
 const provider=new BasicTracerProvider({spanProcessors:[processor]});
 const tracer=provider.getTracer('meta-telegram-games-builder','1.6.0');
 const begin=op=>{if(closed||!operations.includes(op))return null;try{return tracer.startSpan(op)}catch{return null}};
 const end=(span,outcome)=>{if(!span)return;try{const o=outcomes.includes(outcome)?outcome:'error';span.setAttribute('meta.outcome',o);span.setStatus({code:['error','rejected','rate_limited','retained','stale','blocked'].includes(o)?SpanStatusCode.ERROR:SpanStatusCode.OK});span.end()}catch{/* Diagnostics must not change gameplay. */}};
 const classify=(fn,value)=>{try{return fn(value)}catch{return 'error'}};
 return {async measure(op,work,outcome=()=> 'ok'){const span=begin(op);try{const v=await work();end(span,classify(outcome,v));return v}catch(e){end(span,'error');throw e}},
 measureSync(op,work,outcome=()=> 'ok'){const span=begin(op);try{const v=work();end(span,classify(outcome,v));return v}catch(e){end(span,'error');throw e}},
 snapshot:()=>({metrics:[...totals.values()].map(v=>({...v})),recent:recent.map(v=>({...v}))}),
 async close(){if(!closed){closed=true;await provider.shutdown()}}};
}
