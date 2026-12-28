"""Build repaired A02 in this independent stage from source; no overwritten reference or approved scenes. Preserve reversible donor rail creation and intentional active feature visibility in real production batching."""
from pathlib import Path as P
import subprocess,sys
p=P(__file__).resolve().parent;donor=p.parent/'a02-astra-ground-bypass'
def write(n,s):
 f=p/n
 if f.is_symlink():f.unlink()
 f.write_text(s)
old=(donor/'axis-architecture-runtime.mjs').read_text();needle=' const activeTrack=constructRailTrack(fittedCentre,stats);\n';assert old.count(needle)==1
i=old.index(needle);j=old.index(' // Preserve EXACT',i);part=old[i:j];assert part.count('const diag=constructRailTrack')==1
new=part.replace(needle,' let r16Diagnostic=null;\n').replace('diag.visible=false;}','diag.visible=false;r16Diagnostic=diag;}')+needle+" if(r16Diagnostic){root.remove(r16Diagnostic);root.add(r16Diagnostic);}\n"
write('axis-architecture-runtime.mjs',old[:i]+new+old[j:])
s=(donor/'supported-entry-tail.mjs').read_text();old="if(o!==tram&&o!==kiosk&&o!==fallenClock&&!o.name.startsWith('Hanging'))mergeStaticRoot(o)";assert s.count(old)==1
s=s.replace(old,"if(o!==groundTrack&&o!==tram&&o!==kiosk&&o!==fallenClock&&!o.name.startsWith('Hanging'))mergeStaticRoot(o)")
s=s.replace("window.groundProbe=()=>({","window.groundProbe=()=>({productionTrackRegionBatches:groundTrack.children.filter(o=>o.name.endsWith('/ static region batch')).length,oldCrownVisible:rails.priorCrown.filter(o=>o.visible).length,oldMountsVisible:groundTrack.children.filter(o=>o.material?.userData?.std08?.role==='rail-fastener'&&o.visible).length,")
write('supported-entry-tail.mjs',s);write('supported-entry-head.mjs',(donor/'supported-entry-head.mjs').read_text())
s=(donor/'build.py').read_text().replace("'entry.mjs'","'shell-entry.mjs'").replace("'bundle.js'","'shell-bundle.js'").replace("'entry-head.mjs'","'supported-entry-head.mjs'").replace("'entry-tail.mjs'","'supported-entry-tail.mjs'").replace("'Drowned-City-Surface-Forge-'","'Repaired-Drowned-City-Surface-Forge-'")
for n in ('worker.js','shell-entry.mjs','shell-bundle.js'):
 f=p/n
 if f.is_symlink():f.unlink()
write('shell-transport.generated.py',s);subprocess.run([sys.executable,str(p/'shell-transport.generated.py')],cwd=p,check=True)
