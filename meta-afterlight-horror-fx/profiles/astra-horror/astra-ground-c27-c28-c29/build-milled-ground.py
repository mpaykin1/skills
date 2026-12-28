"""Produce a third, separate candidate, preserving the pre-cut Axis reserve and the exact R16 donor. Physical geometry compiled from Blender is losslessly transported."""
from pathlib import Path as P
import subprocess,sys,os
p=P(__file__).resolve().parent
for tag in ['head','tail']:
 s=(p/f'axis-entry-{tag}.mjs').read_text()
 if tag=='head':s="import {applyRailRebates} from './axis-paving-replay.mjs';\n"+s
 else:s=s.replace('const paving=preparePaving(T,root,actualDeck);','const paving=preparePaving(T,root,actualDeck);await applyRailRebates(T,actualDeck,paving);',1).replace("const actual=finalClockCheck.validate(selectedOriginal);","const actual=finalClockCheck.validate(selectedOriginal);")
 (p/f'milled-entry-{tag}.mjs').write_text(s)
if '--cpu' in sys.argv or '--author' in sys.argv:
 s=(p/'axis-cpu-generated.mjs').read_text()
 s="import {applyRailRebates} from './axis-paving-replay.mjs';\n"+s.replace('const paving=preparePaving(T,root,actualDeck);','const paving=preparePaving(T,root,actualDeck);await applyRailRebates(T,actualDeck,paving);',1)
 s=s.replace("'axis-cpu-proof.json'","'milled-cpu-proof.json'").replace("'axis-cpu-physical-paths.json'","'milled-cpu-physical-paths.json'").replace("'axis-hardware/bearings-world.json'","'milled-bearing-keys.json'").replace("for(let part of p.parts)pavingQA", "for(let part of p.parts)pavingQA")
 (p/'milled-cpu-generated.mjs').write_text(s);subprocess.run(['node',str(p/'milled-cpu-generated.mjs')],cwd=p,check=True)
else:
 s=(p/'build.py').read_text().replace("'entry.mjs'","'milled-entry.mjs'").replace("'bundle.js'","'milled-bundle.js'").replace("'entry-head.mjs'","'milled-entry-head.mjs'").replace("'entry-tail.mjs'","'milled-entry-tail.mjs'").replace("'Drowned-City-Surface-Forge-'","'Milled-Drowned-City-Surface-Forge-'");exec(s)
