"""Run the unmodified camera on a truly rebuilt optional track from R16, not a warped screenshot or optical label. Existing accepted physical reserve untouched."""
from pathlib import Path as P
import json, subprocess, numpy as np
from scipy.interpolate import CubicSpline
p=P(__file__).resolve().parent;q=json.loads((p/'rail-axis-study.json').read_text());offset={k['z']:k['dx']for k in q['recommendedNewAxisOffsets']};kn=np.array(sorted(list(offset)+q['fixedDatumStations']));dx=np.array([offset.get(k,0)for k in kn]);cs=CubicSpline(kn,dx,bc_type='clamped')
base='-.65+2.15*Math.sin((8-z)/24*Math.PI*.66)+.30*Math.sin((8-z)*.16)';j=json.dumps;axis="const X="+j(kn.tolist())+",A="+j(cs.c.T.round(12).tolist())+";export function fittedCentre(z){let k=0;while(k<X.length-2&&X[k+1]<z)k++;let d=z-X[k],a=A[k],delta=z<X[0]||z>X[X.length-1]?0:((a[0]*d+a[1])*d+a[2])*d+a[3];return "+base+"+delta;}\n";axis=axis.replace('+delta;}', '+delta-lateral; }').replace('return '+base,'const t=Math.max(0,1-Math.abs((z+10.45)/6)),lateral=.52*t*t*t*(10+t*(-15+6*t));return '+base);(p/'reference-route.mjs').write_text(axis)
src=(p/'architecture-reference.mjs').read_text();old='const curveX=z=>'+base+';';assert src.count(old)==1
(p/'axis-r16-generated.mjs').write_text("import {fittedCentre} from './reference-route.mjs';\n"+src.replace(old,'const curveX=fittedCentre;'))
g=(p/'ground-source.mjs').read_text();bb='-.65+2.15*sin((8-z)/24*Math.PI*.66)+.30*sin((8-z)*.16)';assert bb in g
sp=(p/'sleeper-remnants.mjs').read_text().replace("if(receipt.length!==31)throw Error('31 measured surviving timber sleepers required')","if(receipt.length!==track.children.filter(m=>m.material?.userData?.std08?.role==='rail-wood').length)throw Error('new study source timber count does not match')");(p/'axis-sleeper-generated.mjs').write_text(sp)
g=g.replace('./sleeper-remnants.mjs','./axis-sleeper-generated.mjs')
(p/'axis-ground-generated.mjs').write_text("import {fittedCentre} from './reference-route.mjs';\n"+g.replace(bb,'fittedCentre(z)'))
src=(p/'cpu-ground.py').read_text();src=src[:src.index("js+=((p/'compare-optical")]
src+="""
js=js.replace('./architecture-reference.mjs','./axis-r16-generated.mjs').replace('./ground-source.mjs','./axis-ground-generated.mjs')
js=js[:js.index(' const paving=preparePaving')]
js+=" const groundTrack=root.children.find(q=>q.name==='curved embedded twin tram rails');"
ex=(p/'export-fixtures.part').read_text().replace("'fixtures-stock.json'","'axis-fixtures-stock.json'")
ex=ex.replace('const bundle={source:clouds,rails:beams,woods};','const bundle={source:clouds,rails:beams,woods,trackAudit:state.architecture.railGrade,protected:{clock:fallenClock.position.toArray(),tram:tram.position.toArray(),kiosk:kiosk.position.toArray(),pier:firstPier.position.toArray()}};')
js+=ex
f=p/'axis-export-generated.mjs';f.write_text(js);subprocess.run(['node',str(f)],check=True)
"""
exec(src)
src=(p/'rail-frozen-trace.py').read_text().replace("P/'fixtures-stock.json'","P/'axis-fixtures-stock.json'").replace("P/'reference-rail-trace.json'","P/'axis-actual-trace.json'").replace('Original R16 route remains unaltered by this pass.','Optional rebuilt R16 track; true original terrain resampled under the changed centre line and rebuilt real rail head triangles projected. Mounts still require independent machining.')
exec(src)
