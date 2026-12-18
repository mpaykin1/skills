// Explicit world bounds in shared XZ coordinates; no source geometry mutation.
export class WorldTopology {
 constructor(worlds,{minGap=4,maxGap=200}={}){
  if(!Number.isFinite(minGap)||!Number.isFinite(maxGap)||minGap<=0||maxGap<minGap)throw RangeError('Invalid gap limits');
  this.worlds=new Map();this.edges=new Map();
  for(const w of worlds){if(!w.bounds)continue;const b=w.bounds;if(![b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite)||b.minX>=b.maxX||b.minZ>=b.maxZ||this.worlds.has(w.id))throw Error('Invalid world bounds');this.worlds.set(w.id,b);this.edges.set(w.id,[]);}
  for(const [a,A] of this.worlds)for(const [b,B] of this.worlds){if(a===b)continue;for(const axis of ['x','z']){const k=axis.toUpperCase(),q=axis==='x'?'Z':'X',start=A['max'+k],end=B['min'+k],gap=end-start,lo=Math.max(A['min'+q],B['min'+q]),hi=Math.min(A['max'+q],B['max'+q]);if(gap<minGap||gap>maxGap||hi-lo<minGap)continue;
   const blocked=[...this.worlds].some(([id,C])=>id!==a&&id!==b&&C['min'+k]<end&&C['max'+k]>start&&C['min'+q]<hi&&C['max'+q]>lo);if(blocked)continue;
   this.edges.get(a).push({from:a,to:b,cost:gap,corridor:{axis,start,end,organic:true,bend:Math.min(6,gap*.15)},span:[lo,hi]});
  }}
  for(const [a,edges] of this.edges)for(const e of [...edges])if(!this.edge(e.to,a))this.edges.get(e.to).push({...e,from:e.to,to:a,corridor:{...e.corridor,reverse:true}});
 }
 edge(a,b){return this.edges.get(a)?.find(e=>e.to===b)??null;}
 route(a,b){if(!this.worlds.has(a)||!this.worlds.has(b))return null;const d=new Map([[a,0]]),prev=new Map(),open=new Set(this.worlds.keys());while(open.size){let u=null,best=Infinity;for(const id of open){const v=d.get(id)??Infinity;if(v<best){u=id;best=v;}}if(u===null)break;open.delete(u);if(u===b){const path=[];while(prev.has(u)){const e=prev.get(u);path.unshift(e);u=e.from;}return path;}for(const e of this.edges.get(u)){const n=best+e.cost;if(open.has(e.to)&&n<(d.get(e.to)??Infinity)){d.set(e.to,n);prev.set(e.to,e);}}}return null;}
}
