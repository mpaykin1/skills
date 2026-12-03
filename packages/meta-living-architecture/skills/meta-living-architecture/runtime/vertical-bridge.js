/* META Living Architecture -> Infinite Vertical Worlds. Reuse the host's bridge geometry and shore solver. */
(function(g){'use strict';
const stages=Object.freeze([{id:'abutments',seconds:1.2,parts:4},{id:'deck',seconds:3.2,parts:Math.floor((g.Shore.L+.001)/.13)+1},{id:'rails',seconds:1.8,parts:Math.floor(g.Shore.L/.09)+1}].map(Object.freeze));
function canStart(s){return !!s&&s.mode==='route'&&s.route.mode==='stairs'&&s.route.s<.001&&Math.abs(s.route.v)<.08&&!s.bridgeBuild?.active;}
function start(s){if(!canStart(s))return false;const i=s.tier,revision=(s.bridgeRevision||0)+1;const timeline=g.MetaArchitecture.createTimeline(stages,{buildId:`vertical-bridge:${i}:${revision}`});const b={tier:i,active:true,parts:timeline.sample(0),events:[],elapsed:0,revision};
const host={commit(tx){if(tx.buildId!==timeline.buildId||!b.active||tx.previous!==b.elapsed||tx.events.some(e=>b.events.some(old=>old.eventId===e.eventId)))return false;const done=tx.operation==='complete';b.parts=tx.parts;b.events.push(...tx.events);b.elapsed=tx.next;b.active=!done;if(done)delete s.bridge.buildClosedTier;return true;}};
Object.defineProperty(b,'authority',{value:g.MetaArchitectureSite.createAuthority(timeline,host),enumerable:false});s.bridgeRevision=revision;s.bridgeBuild=b;s.bridge.buildClosedTier=i;return true;}
function tick(s,dt){const b=s.bridgeBuild;if(b?.active)b.authority.advance(b.elapsed+dt);}
function closed(s,i){return !!s.bridgeBuild?.active&&s.bridgeBuild.tier===i;}
function progress(s,i){const b=s.bridgeBuild;return b?.active&&b.tier===i?Object.fromEntries(b.parts.map(p=>[p.id,p.visibleParts])):null;}
g.BridgeAssembly=Object.freeze({canStart,start,tick,closed,progress,stages});})(globalThis);
