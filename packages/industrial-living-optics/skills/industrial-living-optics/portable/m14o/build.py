from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(b).hexdigest()=='70b1c4de7f19cf439a33118d07303114b6e9889f98383fd6ed69e529319d7c4b';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function industrialShell(g,i){',Path('industrial-wall-material.js').read_text()+'\n'+Path('industrial-wall-host.js').read_text()+'\nfunction industrialShell(g,i){')
rep("let skin=wallMaterial(['brick','wood','stone','plaster','brick'][i],400+i).m,wallDark=wallMaterial(['stone','brick','brick','wood','plaster'][i],420+i).m,win=[];", "let skin=m14oWallMaterial(['brick','wood','stone','plaster','brick'][i],400+i),wallDark=m14oWallMaterial(['stone','brick','brick','wood','plaster'][i],420+i),win=[];")
rep('m14nGroup.removeFromParent();batchLocal(shell);m11Build(shell,i,actual,xmin,xmax,back,front,h);','m14nGroup.removeFromParent();batchLocal(shell);m14oRecordWallBatches(shell,i);m11Build(shell,i,actual,xmin,xmax,back,front,h);')
Path('Winter33-M14o-candidate.html').write_text(s)
