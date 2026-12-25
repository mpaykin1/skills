let m09Enabled=true;const m09Tables=new WeakMap();
function m09Pump(q,t){let cache=m09Tables.get(q);if(!cache){cache=m09Build(q);m09Tables.set(q,cache);mobile.m09Pump={...cache.info,scope:'original crank-slider pump only',geometryChanges:0,addedDraws:0,addedLights:0};}return m09Sample(cache,t);}
