const assert=require('node:assert/strict'),{createWinterPlanBroker:B}=require('./winter-plan-broker.js');
const make=()=>{let list=[];return {list,factory(){let w={msgs:[],terminated:false,postMessage(m){this.msgs.push(m)},terminate(){this.terminated=true;}};list.push(w);return w;}}};
function plan(c){const v={};for(let k of ['D','X','A','Y','H','W'])v[k]=new Float64Array([0,.5,1]);return {id:(-c-1n)+'-natural-L',start:c,side:-1,a:1,b:125,far:15,maxGrade:.17,cutFill:{mean:.2,p95:1,max:2},vertical:v,ss:[]};}
function result(w,q,msg=w.msgs.at(-1)){w.onmessage({data:{seed:msg.seed,key:msg.key,ticket:msg.ticket,plan:q}})}
let t=make(),b=B(10429,t.factory);b.prefetch(25n);let w=t.list[0],m=w.msgs[0];assert.equal(b.stats().inFlight,1);assert.equal(m.key,'10429|0:-26');b.update(25n);assert.equal(b.layout(25n),null);result(w,plan(25n));assert.equal(b.peek(25n).state,'ready');assert.equal(b.peek(25n).pinned,true);assert.equal(b.peek(25n).activated,false);assert.equal(b.layout(25n),null);assert.equal(b.stats().late,1);
b.update(70n);b.update(25n);assert.deepEqual(b.layout(25n),plan(25n));let old=w;let active=t.list.at(-1);b.prefetch(6000000000000007n);b.update(6000000000000007n);assert.equal(b.stats().inFlight,1);assert(b.stats().queue<=3);old.onmessage({data:{seed:m.seed,key:m.key,ticket:m.ticket,plan:plan(25n)}});assert(b.stats().stale>0);assert.equal(b.layout(6000000000000007n),null);
active=t.list.at(-1);active.onerror({preventDefault(){}});assert(b.stats().failed>0);assert(active.terminated);assert.equal(b.layout(6000000000000007n),null);
for(let i=0;i<200;i++){b.update(7n+BigInt(i*6));assert(b.stats().queue<=3&&b.stats().inFlight<=1&&b.stats().pins<=3&&b.stats().ready<=4);}
let s=b.stats();assert(s.maxQueue<=3&&s.maxPins<=3);b.dispose();assert.equal(b.stats().inFlight,0);assert.equal(b.stats().ready,0);
t=make();b=B('seedB',t.factory);b.prefetch(25n);w=t.list[0];m=w.msgs[0];w.onmessage({data:{seed:'seedA',key:m.key,ticket:m.ticket,plan:plan(25n)}});assert.equal(b.stats().stale,1);assert.equal(b.peek(25n).state,'running');let bad=plan(25n);bad.maxGrade=.190001;result(w,bad,m);assert.equal(b.peek(25n).state,'failed');b.update(25n);assert.equal(b.layout(25n),null);b.dispose();
b=B('failure',()=>{throw Error('worker blocked')});b.update(25n);assert.equal(b.layout(25n),null);assert(b.stats().disabled);b.dispose();
// Stable stationary lookahead cannot churn a fifth result against four slots.
t=make();b=B(10429,t.factory);b.update(25n);w=t.list[0];let n=0;
while(b.stats().inFlight){let a=w.msgs.at(-1);result(w,null,a);b.update(25n);if(++n>4)throw Error('unbounded ready churn');}
let submitted=b.stats().submitted;for(let i=0;i<200;i++)b.update(25n);assert.equal(b.stats().submitted,submitted);assert.equal(b.stats().inFlight,0);b.dispose();
console.log(JSON.stringify({stableNoChurn:true,lateSnapshot:true,safeReentry:true,staleTicket:true,wrongSeed:true,workerError:true,constructionFail:true,invalidGrade:true,rapidSeekCount:200,maxQueue:s.maxQueue,maxPinned:s.maxPins,scope:'broker negative controls using synthetic descriptor and worker adapter only'}));
