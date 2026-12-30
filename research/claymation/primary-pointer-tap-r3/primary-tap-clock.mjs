// Independent reusable gate matching the native-tested Claywood3 event-timestamp semantics.
export function createPrimaryTapClock(windowMs=330,now=()=>performance.now()){
 if(!Number.isFinite(windowMs)||windowMs<=0)throw RangeError('invalid window');
 let last=-1000;
 return {reset(){last=-1000},tap(event){
   if(!event.isPrimary)return 'ignore';
   const t=Number.isFinite(event.timeStamp)&&event.timeStamp>=0?event.timeStamp:now();
   if(t>=last&&t-last<windowMs){last=-1000;return 'double'}
   last=t;return 'single';
 }};
}
