from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(b).hexdigest()=='d30e0170771abf7a3ea4d2098c41860186ebef7edb5d4b38bdc979d6d39dc24d';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function industrialShell(g,i){',Path('panel-geometry.js').read_text()+'\n'+Path('panel-material.js').read_text()+'\n'+Path('panel-host.js').read_text()+'\nfunction industrialShell(g,i){')
rep('shell.userData.stencilInspection=true;shell.userData.industryHouse=true;','shell.userData.stencilInspection=true;shell.userData.industryHouse=true;const m14nGroup=colGroup(shell,\'Ветхие ремонтные стальные панели\');')
rep("colBox(shell,skin,x,lower*.5,zz,th,lower,bay-.24,'Нижняя часть боковой стены');","let m14nWall=colBox(shell,skin,x,lower*.5,zz,th,lower,bay-.24,'Нижняя часть боковой стены');let m14nSide=x===xmin?-1:1;if(i!==2||k%2===0||k===bays-1)m14nBuildPart(m14nGroup,m14nWall,m14nPlan(i,k,m14nSide,bay,lower,x,zz,front,back),actual);")
# Temporarily detach the new repair group so protected original shell batching remains exact.
rep('colFlushBolts();batchLocal(shell);m11Build(shell,i,actual,xmin,xmax,back,front,h);','colFlushBolts();m14nGroup.removeFromParent();batchLocal(shell);m11Build(shell,i,actual,xmin,xmax,back,front,h);shell.add(m14nGroup);m14nFinishGroup(shell,m14nGroup);')
rep('function initializeTour(){refreshSolidBoxes();','function initializeTour(){refreshSolidBoxes();mobile.m14nRouteProof=m14nActualRoute;')
Path('Winter32-M14n-candidate.html').write_text(s)
