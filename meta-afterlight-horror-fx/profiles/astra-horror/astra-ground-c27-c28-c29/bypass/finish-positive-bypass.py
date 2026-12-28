"""Run only after completed authoring/physical checks; refuses missing or negative candidate inputs. No Chromium launched here and no status promotion."""
from pathlib import Path as P
import json,subprocess,os,sys
p=P(__file__).resolve().parent;py=sys.executable;j=lambda f:json.loads((p/f).read_text())
for f in ['axis-packing-solid-proof.json','axis-milling-topology.json','axis-hardware/seat-solid-proof.json','axis-physical-support-patches.json']:
 assert (p/f).is_file(),f
assert not j('axis-packing-solid-proof.json')['unresolved'] and not j('axis-milling-topology.json')['openOrDegenerate']and not j('axis-hardware/seat-solid-proof.json')['closedFailures'] and not j('axis-hardware/seat-solid-proof.json')['above1mm3']
def run(label,args,env={}):
 with (p/label).open('w')as out:subprocess.run(args,cwd=p,env={**os.environ,**env},stdout=out,stderr=subprocess.STDOUT,check=True)
run('final-cast-pack.log',[py,'axis-pack-castings.py'])
# Use staged production input composers without repeating old pre-milling CPU runs unnecessarily.
run('final-milled-preamble.log',[py,'build-milled-ground.py'])
m=(p/'milled-entry-head.mjs').read_text();assert 'applyRailRebates'in m
src=(p/'axis-cpu-generated.mjs').read_text()
src="import {applyRailRebates} from './axis-paving-replay.mjs';\n"+src.replace('const paving=preparePaving(T,root,actualDeck);','const paving=preparePaving(T,root,actualDeck);await applyRailRebates(T,actualDeck,paving);',1);src=src.replace("'axis-cpu-proof.json'","'milled-cpu-proof.json'").replace("'axis-cpu-physical-paths.json'","'milled-cpu-physical-paths.json'").replace("'axis-hardware/bearings-world.json'","'milled-bearing-keys.json'");(p/'milled-cpu-generated.mjs').write_text(src)
run('bypass-supported-build.log',[py,'build-supported-ground.py'])
run('bypass-supported-cpu.log',[py,'build-supported-ground.py','--cpu'],{'PATHS':'1'})
q=j('supported-cpu-proof.json');assert q['contactFailures']==0 and q['allDirected']and q['railDirected']and not q['railFixtureAudit']['topologyBad'],q['railFixtureAudit']['topologyBad']
run('bypass-protected-export.log',[py,'ground-preserved-props.py'])
run('bypass-protected-proof.log',['nice','-n','10','blender','-b','-t','1','--factory-startup','--python-exit-code','1','-P',str(p/'ground-prop-boolean.py')])
r=j('supported-prop-physical-proof.json');assert not r['trueVolumeAbove1mm3']and not r['openSurfaceHits'],(r['trueVolumeAbove1mm3'],r['openSurfaceHits']);print('actual donor protected gates true')
