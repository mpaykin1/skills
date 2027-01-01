import assert from 'node:assert/strict';
import {createGatePhase} from './gate-phase.mjs';
let n=0;const ok=b=>{assert(b);n++};
const good={repaired:true,clear:true,near:true,supported:true,inEnvelope:false,frozen:false,echo:false};
for(let initial=0;initial<180;initial++){
 const g=createGatePhase();ok(g.phase(initial)===initial);
 for(const k of ['repaired','clear','near','supported'])ok(!g.toggle(initial,{...good,[k]:false}));
 for(const k of ['inEnvelope','frozen','echo'])ok(!g.toggle(initial,{...good,[k]:true}));
 ok(g.toggle(initial,good));ok(g.canTraverse(initial,{clear:true,districtRate:1}));
 for(let d=0;d<120;d++)ok(g.phase(initial+d)===initial);
 ok(g.bookmark()===null);ok(!g.toggle(initial+120,{...good,inEnvelope:true}));ok(g.state(initial+120).pending);
 g.sync(initial+121,{repaired:true,inEnvelope:true});ok(g.state(initial+121).held);
 const at=initial+122;g.sync(at,{repaired:true,inEnvelope:false});ok(!g.state(at).held&&g.phase(at)===initial);
 ok(g.phase(at+1)===(initial+1)%180);ok(!g.canTraverse(at,{clear:true,districtRate:1}));
 const mark=g.bookmark();ok(g.restoreBookmark((mark+20)%180));ok(g.restoreBookmark(mark));ok(g.phase(at)===initial);
}
console.log(JSON.stringify({checks:n,scope:'generic policy only; actual source collision/renderer tests separately'}))
