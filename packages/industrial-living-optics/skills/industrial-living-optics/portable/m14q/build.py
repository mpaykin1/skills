from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(b).hexdigest()=='a4dde0db103894e7f2805d18bddcc9eca62e2b7ed7460c74824cecdc0025cc27';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function industrialShell(g,i){',Path('window-geometry.js').read_text()+'\n'+Path('window-material.js').read_text()+'\n'+Path('window-host.js').read_text()+'\nfunction industrialShell(g,i){')
rep("const m14nGroup=colGroup(shell,'Ветхие ремонтные стальные панели');","const m14nGroup=colGroup(shell,'Ветхие ремонтные стальные панели'),m14qGroup=colGroup(shell,'Глубокие промышленные окна');")
rep('makeWindow(shell,x+side*.15,wy,zz,side*Math.PI/2,550+i,k,side===1?1:0,ww-.09,wh-.08,win);','m14qMakeWindow(m14qGroup,x+side*.15,wy,zz,side*Math.PI/2,550+i,k,side===1?1:0,ww-.09,wh-.08,win,actual);')
rep('m14nGroup.removeFromParent();batchLocal(shell);m14oRecordWallBatches(shell,i);m11Build(shell,i,actual,xmin,xmax,back,front,h);shell.add(m14nGroup);m14nFinishGroup(shell,m14nGroup);','m14nGroup.removeFromParent();m14qGroup.removeFromParent();batchLocal(shell);m14oRecordWallBatches(shell,i);m11Build(shell,i,actual,xmin,xmax,back,front,h);shell.add(m14nGroup);m14nFinishGroup(shell,m14nGroup);shell.add(m14qGroup);m14qFinish(shell,m14qGroup);')
rep('(o.material.transparent&&o.material!==saltMat))return;let key=', '(o.material.transparent&&o.material!==saltMat&&!o.material.userData.m14qGlass))return;let key=')
rep('&&!o.material?.transparent&&o.geometry?.attributes.position)meshes.push(o);','&&(!o.material?.transparent||o.material?.userData?.m14qGlass)&&o.geometry?.attributes.position)meshes.push(o);')
rep('mobile.m14nRouteProof=m14nActualRoute;','mobile.m14nRouteProof=m14nActualRoute;mobile.m14qRouteProof=m14qActualRoute;')
Path('Winter35-M14q-candidate.html').write_text(s)
