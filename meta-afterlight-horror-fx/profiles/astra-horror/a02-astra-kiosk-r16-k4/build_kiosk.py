from pathlib import Path
import hashlib,json,os
p=Path(__file__).resolve().parent;b=p.parent/'drowned-city-reference-round16'
for mode,d in [('compact','a4cc8f60134e073fceb5402836c66471b6362f69a809486416950247c7d40a87'),('hq','b5f462ed8eb362485e875105ba20d778b72182815b2c1841b1d172865ac22e30')]:
 assert hashlib.sha256((b/f'Drowned-City-Surface-Forge-{mode}.html').read_bytes()).hexdigest()==d
for q in list(b.glob('*.mjs'))+[b/'art-kit.source.js']:
 if q.name not in ('entry.mjs','entry-head.mjs','entry-tail.mjs') and not (p/q.name).exists():(p/q.name).symlink_to(q)
head=(b/'entry-head.mjs').read_text();tail=(b/'entry-tail.mjs').read_text()
def repl(t,a,b):
 assert t.count(a)==1,a
 return t.replace(a,b)
(p/'entry-head.mjs').write_text(head+"\nimport {createKioskStudy} from './kiosk-study.mjs';\n")
t=repl(tail," root.updateMatrixWorld(true);state.assetIntegration={"," const kioskStudy=createKioskStudy(T,kioskBuild,{mergeGeometries,compactAsset,compact:N===512,water,wetReceiver:wetBounce.receipt,debug:location.search.includes('kiosk-study-test')});window.kioskStudyMode=v=>{kioskStudy.set(!!v);water.userData.invalidate()};window.kioskStudyProbe=()=>kioskStudy.probe();window.kioskStudyLight=on=>{kioskStudy.optics(!!on);water.userData.invalidate();};motionObjects.push(kioskStudy);\n root.updateMatrixWorld(true);state.assetIntegration={")
t=repl(t,"water.userData.initWater();state.previewReady=true;", "kioskStudy.mount();kioskStudy.set(!location.search.includes('kiosk-study-base'));water.userData.initWater();state.previewReady=true;")
(p/'entry-tail.mjs').write_text(t)
import sys
if '--cpu-only' not in sys.argv:exec(compile((b/'build.py').read_text(),str(p/'overlay_build.py'),'exec'),{'__file__':str(p/'overlay_build.py')})
