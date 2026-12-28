"""Rebuild the fully load-bearing candidate from the physically milled reserve without ever overwriting either donor."""
from pathlib import Path as P
import sys,subprocess
p=P(__file__).resolve().parent
for tag in ['head','tail']:
 s=(p/f'milled-entry-{tag}.mjs').read_text()
 if tag=='head':s="import {installCastRailSupports} from './axis-castings.mjs';\n"+s
 else:s=s.replace('const fittings=await replaySeats(T,root,groundTrack,addProp);','const fittings=await replaySeats(T,root,groundTrack,addProp);installCastRailSupports(T,root,groundTrack,fittings,addProp);',1)
 if tag=='tail':s=s.replace(' window.groundProbe=',(p/'ground-evidence-ab.part').read_text()+' window.groundProbe=').replace('fixtureBytes:fittings.bytes,','fixtureBytes:fittings.bytes,castSupportCount:fittings.castingCount,rebatedPieces:paving.rebateCount,')
 (p/f'supported-entry-{tag}.mjs').write_text(s)
if '--cpu' in sys.argv:
 s=(p/'milled-cpu-generated.mjs').read_text();s="import {installCastRailSupports} from './axis-castings.mjs';\n"+s.replace('const fittings=await replaySeats(T,root,groundTrack,addProp);','const fittings=await replaySeats(T,root,groundTrack,addProp);installCastRailSupports(T,root,groundTrack,fittings,addProp);',1)
 s=s.replace("'milled-cpu-proof.json'","'supported-cpu-proof.json'").replace("'milled-cpu-physical-paths.json'","'supported-cpu-physical-paths.json'").replace("'milled-bearing-keys.json'","'supported-bearing-keys.json'");(p/'supported-cpu-generated.mjs').write_text(s);subprocess.run(['node',str(p/'supported-cpu-generated.mjs')],cwd=p,check=True)
else:
 s=(p/'build.py').read_text().replace("'entry.mjs'","'supported-entry.mjs'").replace("'bundle.js'","'supported-bundle.js'").replace("'entry-head.mjs'","'supported-entry-head.mjs'").replace("'entry-tail.mjs'","'supported-entry-tail.mjs'").replace("'Drowned-City-Surface-Forge-'","'Supported-Drowned-City-Surface-Forge-'");exec(s)
