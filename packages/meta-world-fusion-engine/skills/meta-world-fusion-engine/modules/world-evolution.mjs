// Pure projections from authoritative narrative facts. Never mutate source assets.
export class WorldEvolution {
 constructor(rules=[],host){this.host=host;this.rules=structuredClone(rules);this.applied=new Map();const keys=new Set();for(const r of this.rules){if(!r.world||!r.target||!Array.isArray(r.when)||!r.when.length||!Object.hasOwn(r,'before')||!Object.hasOwn(r,'after'))throw Error('Invalid evolution rule');const k=JSON.stringify([r.world,r.target]);if(keys.has(k))throw Error('Duplicate evolution target');keys.add(k);}}
 bind(narrative){this.narrative=narrative;return this;}
 project(world){const s=this.narrative.engine.snapshot();return this.rules.filter(r=>r.world===world).map(r=>({target:r.target,value:structuredClone(r.when.every(c=>Object.hasOwn(s.facts,c.key)&&s.facts[c.key]===c.equals)?r.after:r.before)}));}
 sync(world){if(!this.host||!world)return;const projection=this.project(world),signature=JSON.stringify(projection);if(this.applied.get(world)===signature)return; // Host applies complete projection atomically and idempotently.
 this.host.applyEvolution(world,projection);this.applied.set(world,signature);}
 invalidate(world){if(world)this.applied.delete(world);else this.applied.clear();}
}
