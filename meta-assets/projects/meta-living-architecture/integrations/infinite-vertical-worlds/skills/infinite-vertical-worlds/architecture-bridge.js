/* META Living Architecture — tier-scoped bridge assembly with durable, validated checkpoint. */
(function(g){'use strict';
const stages=Object.freeze([{id:'abutments',seconds:1.2,parts:4},{id:'deck',seconds:3.2,parts:Math.floor((g.Shore.L+.001)/.13)+1},{id:'rails',seconds:1.8,parts:Math.floor(g.Shore.L/.09)+1}].map(Object.freeze));
const schema='meta-vertical-bridge/1', key='meta.cascades.bridge.v1', signature=stages.map(x=>`${x.id}:${x.seconds}:${x.parts}`).join('|');
const duration=stages.reduce((v,s)=>v+s.seconds,0);
function canStart(s){return !!s&&s.mode==='route'&&s.route.mode==='stairs'&&s.route.s<.001&&Math.abs(s.route.v)<.08&&!s.bridgeBuild?.active;}
function valid(d){return !!d&&d.schema===schema&&d.signature===signature&&d.seed===42&&Number.isSafeInteger(d.tier)&&Math.abs(d.tier)<=1e10-10&&Number.isSafeInteger(d.revision)&&d.revision>=1&&d.revision<Number.MAX_SAFE_INTEGER&&Number.isFinite(d.elapsed)&&d.elapsed>=0&&d.elapsed<=duration;}
function install(s,d){if(!valid(d)||s.tier!==d.tier||!canStart(s))return false;
 const timeline=g.MetaArchitecture.createTimeline(stages,{buildId:`vertical-bridge:${d.tier}:${d.revision}`});const events=[];timeline.advance(0,d.elapsed,e=>events.push(e));const b={tier:d.tier,active:d.elapsed<timeline.duration,parts:timeline.sample(d.elapsed),events,elapsed:d.elapsed,revision:d.revision};
 const host={commit(tx){if(tx.buildId!==timeline.buildId||!b.active||tx.previous!==b.elapsed||tx.events.some(e=>b.events.some(old=>old.eventId===e.eventId)))return false;const done=tx.operation==='complete';b.parts=tx.parts;b.events.push(...tx.events);b.elapsed=tx.next;b.active=!done;if(done)delete s.bridge.buildClosedTier;return true;}};
 Object.defineProperty(b,'authority',{value:g.MetaArchitectureSite.createAuthority(timeline,host,{elapsed:d.elapsed}),enumerable:false});s.bridgeRevision=d.revision;s.bridgeBuild=b;if(b.active)s.bridge.buildClosedTier=d.tier;else delete s.bridge.buildClosedTier;return true;
}
function start(s){if(!canStart(s))return false;return install(s,{schema,signature,seed:42,tier:s.tier,revision:(s.bridgeRevision||0)+1,elapsed:0});}
function tick(s,dt){const b=s.bridgeBuild;if(b?.active)b.authority.advance(b.elapsed+dt);}
function closed(s,i){return !!s.bridgeBuild?.active&&s.bridgeBuild.tier===i;}
function progress(s,i){const b=s.bridgeBuild;return b?.active&&b.tier===i?Object.fromEntries(b.parts.map(p=>[p.id,p.visibleParts])):null;}
function snapshot(s){const b=s?.bridgeBuild;if(!b)return null;return {schema,signature,seed:42,tier:b.tier,revision:b.revision,elapsed:b.elapsed};}
function read(storage){try{const raw=storage?.getItem(key);if(!raw||raw.length>1024)return null;const d=JSON.parse(raw);return valid(d)?d:null;}catch{return null;}}
function write(storage,s){const d=snapshot(s);if(!d||!valid(d))return false;try{storage.setItem(key,JSON.stringify(d));return true;}catch{return false;}}
function restore(storage,create){const d=read(storage);if(!d)return null;const s=create(d.tier);return install(s,d)?s:null;}
g.BridgeAssembly=Object.freeze({canStart,start,tick,closed,progress,stages,snapshot,read,write,restore,key,duration});})(globalThis);
