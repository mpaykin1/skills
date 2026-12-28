"""Generate optional comparison build on the physically resampled centre line. The immutable R16 diagnostic is separate from the active track. Does not edit original files."""
from pathlib import Path as P
import json,sys,os
p=P(__file__).resolve().parent
def write(name,s):(p/name).write_text(s)
alt=json.loads((p/'axis-fixtures-stock.json').read_text());num=len(alt['source']);wn=len(alt['woods']);W=p/'axis-hardware'
w=W/'fixture_codec.py';w.write_text((p/'fixture_codec.py').read_text().replace('N=418','N='+str(num)))
if '--codec' in sys.argv:
 import subprocess
 subprocess.run([sys.executable,str(W/'pack-fittings.py')],cwd=W,check=True);sys.exit()
src=(p/'architecture-reference.mjs').read_text();start=src.index(' const railRan=rng(50606)');end=src.index(' // Preserve EXACT random stream downstream',start);part=src[start:end];split=part.index(' root.updateMatrixWorld');old=part[:split].split('const curveX=z=>')[1].split(';')[0]
# Source implementation is shared. Candidate runs normally. Immutable geometry is allocated only for explicit local A/B.
part=' function constructRailTrack(curveX,ts){const railRan=rng(50606);\n'+part[split:].replace('stats.','ts.')+'return track;}\n const activeTrack=constructRailTrack(fittedCentre,stats);\n if(new URLSearchParams(globalThis.location?.search||globalThis.qaAxisDiagnosticQuery||"").has("ground-proof")) {const diag=constructRailTrack(z=>'+old+',{railCurves:0,railFasteners:0});diag.userData.immutableGround=true;diag.visible=false;}\n'
src=src[:start]+part+src[end:];write('axis-architecture-runtime.mjs',"import {fittedCentre} from './reference-route.mjs';\n"+src)
g=(p/'axis-ground-generated.mjs').read_text().replace("'./axis-sleeper-generated.mjs'","'./axis-sleeper-runtime.mjs'").replace("'./ground-placement-mask.mjs'","'./axis-placement-mask.mjs'")
g=g.replace("root.traverse(o=>{if(!o.isMesh||deck.includes(o)","root.traverse(o=>{for(let p=o;p;p=p.parent)if(p.userData.immutableGround)return;if(!o.isMesh||deck.includes(o)")
write('axis-ground-runtime.mjs',g);write('axis-sleeper-runtime.mjs',(p/'sleeper-remnants.mjs').read_text().replace('receipt.length!==31','receipt.length!=='+str(wn)).replace('31 measured surviving','corrected-datum '+str(wn)+' measured surviving'))
if not (p/'axis-placement-mask.mjs').exists():write('axis-placement-mask.mjs',"export const PRECHECKED='';export const EXPECTED_COUNT=-1;\n")
write('axis-fixture-unpack.mjs',(p/'fixture-unpack.mjs').read_text().replace('./rail-fittings-stock.mjs','./axis-hardware/rail-fittings-stock.mjs').replace('N=418','N='+str(num)))
r=(p/'rail-fixture-replay.mjs').read_text().replace('./rail-fittings-stock.mjs','./axis-hardware/rail-fittings-stock.mjs').replace('./fixture-unpack.mjs','./axis-fixture-unpack.mjs').replace('orig.length!==418','orig.length!=='+str(num))
bs=(p/'rail-physical-bearings.mjs').read_text().replace('[-.021,.013]','[-.041,-.030,-.021,-.009,0,.013,.025,.037]').replace('[-.028,.023]','[-.049,-.037,-.028,-.019,-.006,.006,.015,.023,.035,.047]');write('axis-bearing-planes.mjs',bs)
r=r.replace('./rail-physical-bearings.mjs','./axis-bearing-planes.mjs')
r="import {jointedRails} from './axis-ground-runtime.mjs';\n"+r.replace("const bed=fitBearingKeys(T,track,orig);", "const stages=jointedRails(T,track,add);stages.mode(true);const bed=fitBearingKeys(T,track,orig);stages.mode(false);for(let part of [...stages.pairs,...stages.sleepers.result]){part.g.dispose();part.m.dispose();}")
write('axis-replay.mjs',r)
head=(p/'entry-head.mjs').read_text().replace('./architecture-reference.mjs','./axis-architecture-runtime.mjs').replace('./ground-source.mjs','./axis-ground-runtime.mjs').replace('./rail-fixture-replay.mjs','./axis-replay.mjs');write('axis-entry-head.mjs',head)
t=(p/'entry-tail.mjs').read_text();k='const fittings=await replaySeats(T,root,groundTrack,addProp);';t=t.replace(k,k+"const originalQA=root.children.find(q=>q.userData.immutableGround);function switchTrack(on){groundTrack.visible=!!on;if(originalQA)originalQA.visible=!on;}")
t=t.replace('if(groundProof){fittings.mode(false);','if(groundProof){switchTrack(false);fittings.mode(false);').replace('baseRain.setEnabled(false);fittings.mode(true);','baseRain.setEnabled(false);switchTrack(true);fittings.mode(true);')
t=t.replace('on=!!on;groundWeather(on);fittings.mode(on);','on=!!on;groundWeather(on);switchTrack(on);fittings.mode(on);');write('axis-entry-tail.mjs',t)
if '--cpu' in sys.argv:
 src=(p/'cpu-ground.py').read_text().replace('entry-tail.mjs','axis-entry-tail.mjs').replace('entry-head.mjs','axis-entry-head.mjs').replace("s=s[:s.index(' const referenceBounceCamera=')]","s=s[:s.index(' const referenceBounceCamera=')]")
 src=src.replace("f=p/'cpu-exact-generated.mjs'","js=js.replace(\"'cpu-proof.json'\",\"'axis-cpu-proof.json'\").replace(\"'bearings-world.json'\",\"'axis-hardware/bearings-world.json'\").replace(\"'cpu-physical-paths.json'\",\"'axis-cpu-physical-paths.json'\");f=p/'axis-cpu-generated.mjs'")
 src=src.replace("if __import__('os').environ.get('SITE_STUDY'):", "if False:")
 # Only derivative for the true new rail tangent; keep independent 24 real gap ray tests intact.
 src=src.replace("js+=((", "js+=((")
 src=src.replace("if False:js=",'''js=js.replace("if(!foot){let min=Infinity","if(!foot||best>=1e-6){let min=Infinity").replace("terrainMisses.push({id:r.id,contact,tests,min,near,deck:", "terrainMisses.push({id:r.id,contact,tests,nearRayResultM:foot?best:null,reason:foot?'inexact shifted ray on a Float32 perimeter: exact triangle/point and real terrain ray required':'no shared ray on rounded perimeter',min,near,deck:").replace("function probeRoof(on){fittings.mode(on);","function probeRoof(on){switchTrack(on);fittings.mode(on);").replace("R16 source before","uncut refitted alignment stock before machining").replace("const dx=(2.15*Math.cos((8-z)/24*Math.PI*.66)*-Math.PI*.66/24-.048*Math.cos((8-z)*.16));","const dx=(fittedCentre(z+.0001)-fittedCentre(z-.0001))/.0002;")
js="globalThis.qaAxisDiagnosticQuery=process.env.AUTHOR?'?ground-author':'?ground-proof';import {fittedCentre} from './reference-route.mjs';\\n"+js
if False:js=''')
 if '--seats-only' in sys.argv:
  src=src.replace("subprocess.run(['node',str(f)],check=True)", """js=js[:js.index(' // Compare source-selected physical paths before/after.')]+(p/'actual-bearings-only.part').read_text();f.write_text(js);subprocess.run(['node',str(f)],check=True)""")
 exec(src)
elif '--mask' in sys.argv:
 s=(p/'compile-masks.py').read_text().replace('cpu-proof.json','axis-cpu-proof.json').replace('ground-placement-mask.mjs','axis-placement-mask.mjs');exec(s)
elif '--build' in sys.argv:
 s=(p/'build.py').read_text().replace("'entry.mjs'","'axis-entry.mjs'").replace("'bundle.js'","'axis-bundle.js'").replace("'entry-head.mjs'","'axis-entry-head.mjs'").replace("'entry-tail.mjs'","'axis-entry-tail.mjs'").replace("'Drowned-City-Surface-Forge-'","'Axis-Drowned-City-Surface-Forge-'");exec(s)
