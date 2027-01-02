// Source-neutral shared geometry action transaction helpers.
// Index ownership and exact component preservation are separate from
// physical certification of the combined motion.
export function verifyDisjoint(sortedOwner, ...readOrWriteLists) {
 if(!Array.isArray(sortedOwner)&&!ArrayBuffer.isView(sortedOwner))throw Error('owner list');
 for(let i=0;i<sortedOwner.length;i++)if(!Number.isInteger(sortedOwner[i])||sortedOwner[i]<0||(i&&sortedOwner[i]<=sortedOwner[i-1]))throw Error('owner ordering');
 let reads=0;
 for(const a of readOrWriteLists)for(const key of a){
  if(!Number.isInteger(key)||key<0)throw Error('source index');
  let lo=0,hi=sortedOwner.length;
  while(lo<hi){const m=(lo+hi)>>>1;if(sortedOwner[m]<key)lo=m+1;else hi=m}
  if(sortedOwner[lo]===key)throw Error('shared source region');
  reads++;
 }
 return{support:sortedOwner.length,armReads:reads,overlap:0};
}
export function mergePendingRanges(pending, fresh, length) {
 const all=[...pending,...fresh].map(({start,count})=>{
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(count)||start<0||count<=0||start+count>length)throw Error('range');
  return[start,start+count]
 }).sort((a,b)=>a[0]-b[0]);
 const merged=[];
 for(const r of all){const v=merged.at(-1);if(v&&r[0]<=v[1])v[1]=Math.max(v[1],r[1]);else merged.push(r)}
 return merged.map(([start,end])=>({start,count:end-start}));
}
