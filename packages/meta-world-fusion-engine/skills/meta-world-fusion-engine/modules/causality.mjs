// Declarative, deterministic narrative state shared by all world adapters.
const clone = x => JSON.parse(JSON.stringify(x));
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const key = k => {if(typeof k !== 'string' || !k || ['__proto__','constructor','prototype'].includes(k)) throw Error('Invalid key'); return k;};
export class CausalityEngine {
  constructor(rules, saved=null){
    this.rules=new Map();
    for(const r of clone(rules)){key(r.id);if(this.rules.has(r.id))throw Error('Duplicate rule');this.rules.set(r.id,r);}
    this.state=saved?clone(saved):{version:1,facts:{},choices:{},completed:{},events:[]};
    if(this.state.version!==1)throw Error('Unsupported save version');
  }
  available(id,s=this.state){const r=this.rules.get(id);if(!r||own(s.completed,id))return false;
    if(r.group&&own(s.choices,key(r.group)))return false;
    return (r.requires||[]).every(k=>own(s.completed,key(k))) && (r.when||[]).every(c=>own(s.facts,key(c.key))&&s.facts[c.key]===c.equals);
  }
  dispatch(id,world){if(!this.available(id))return false;const r=this.rules.get(id);if(r.world&&r.world!==world)return false;
    const next=clone(this.state);
    for(const [k,v] of Object.entries(r.set||{})){key(k);if(v!==null&&!['string','number','boolean'].includes(typeof v))throw Error('Facts must be scalar');next.facts[k]=v;}
    if(r.group)next.choices[key(r.group)]=id;
    next.completed[key(id)]=true;next.events.push({id,world:world??null,seq:next.events.length+1});this.state=next;return true;
  }
  fact(k){return own(this.state.facts,key(k))?this.state.facts[k]:undefined;}
  snapshot(){return clone(this.state);}
  availableIn(world){return [...this.rules.values()].filter(r=>(!r.world||r.world===world)&&this.available(r.id)).map(r=>r.id);}
}
// Proposed narrative, not a replacement for existing game scripts.
export const fusionStory=[
{id:'knight_discovery',world:'knight',set:{fractureKnown:true}},
{id:'afterlight_restore',world:'afterlight',requires:['knight_discovery'],group:'machine',set:{machine:'restored',cityPower:true}},
{id:'afterlight_disable',world:'afterlight',requires:['knight_discovery'],group:'machine',set:{machine:'disabled',cityPower:false}},
{id:'mayhem_powered_route',world:'mayhem',when:[{key:'cityPower',equals:true}],group:'cityRoute',set:{cityReached:true}},
{id:'mayhem_dark_route',world:'mayhem',when:[{key:'cityPower',equals:false}],group:'cityRoute',set:{cityReached:true}},
{id:'echo_origin',world:'echo',when:[{key:'cityReached',equals:true}],set:{originKnown:true}}
];
