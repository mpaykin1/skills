// Pure routing only. The host confirms each prepared musical boundary before commit.
const moods=['calm','explore','danger','combat','victory'];
export class MusicGraph {
 constructor(data,initial){
  if(data?.schema!=='music-transition-graph-v1'||!Array.isArray(data.states)||!Array.isArray(data.transitions)||!data.routes)throw Error('Invalid graph');
  this.states=new Map(data.states.map(s=>[s.id,s]));this.edges=new Map();
  if(!this.states.has(initial)||this.states.size!==data.states.length)throw Error('Invalid initial state');
  for(const e of data.transitions)if(e.eligible===true&&e.approved===true){if(!this.states.has(e.source)||!this.states.has(e.target))throw Error('Invalid edge');if(!this.edges.has(e.source))this.edges.set(e.source,new Set());this.edges.get(e.source).add(e.target);}
  this.routes=data.routes;this.current=initial;this.mood=this.states.get(initial).mood;this.pending=null;
 }
 request(mood){if(!moods.includes(mood))throw Error('Unknown mood');this.mood=mood;}
 next(){if(this.pending)return this.pending;const r=this.routes[this.current]?.[this.mood];if(!r||r.next===this.current)return null;if(!this.edges.get(this.current)?.has(r.next))throw Error('Unapproved route');return this.pending=Object.freeze({from:this.current,to:r.next,target:r.target});}
 commit(transition){if(!this.pending||transition!==this.pending)throw Error('Only commit the scheduled, completed transition');this.current=transition.to;this.pending=null;}
 cancel(){this.pending=null;}
}
