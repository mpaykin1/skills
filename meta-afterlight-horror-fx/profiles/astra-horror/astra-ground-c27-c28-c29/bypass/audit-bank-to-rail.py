"""Independently check all new shore/debris vs all final rail, timber and fitting solids. Never discard a surviving AABB pair."""
from pathlib import Path as P
import subprocess,os
p=P(__file__).resolve().parent
part=(p/'ground-preserved-props.part').read_text()
a=part.index(' for(let[name,obj]');b=part.index(' for(let [i,r] of fixtures.entries())')
part=part[:a]+""" for(let j=fixtures.length-1;j>=0;--j){if(fixtures[j].kind!=='ground')environment.push(fixtures.splice(j,1)[0])}
"""+part[b:]
part=part.replace("supported-protected-props.json","bank-rail-exact-input.json")
s=(p/'supported-cpu-generated.mjs').read_text();s=s[:s.index(' // Compare source-selected physical paths before/after.')]+part
out=p/'bank-world.generated.mjs';out.write_text(s);subprocess.run(['node',str(out)],cwd=p,check=True)
s=(p/'ground-prop-boolean.py').read_text().replace('supported-protected-props.json','bank-rail-exact-input.json').replace('supported-prop-physical-proof.json','bank-rail-exact-result.json').replace('All new terrain/debris/rail/wood/fitting parts vs existing protected clock, tram, kiosk and first pier.','All new terrain and debris solids vs all new assembled rail, broken timber and hardware solids.').replace('Inherited existing prop geometry is not altered.','The immutable component geometry and transforms are used.')
out=p/'bank-alignment-boolean.generated.py';out.write_text(s);subprocess.run(['blender','-b','-t','1','--factory-startup','--python-exit-code','1','-P',str(out)],cwd=p,check=True)
