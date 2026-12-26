from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(b).hexdigest()=='8d21f9c596159b439f230e454b82b9855e7e909d7ccb1d0817e2b1a6109e5606';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function m14nFinishGroup(shell,group){',Path('exact-index.js').read_text()+'\n'+Path('index-host.js').read_text()+'\nfunction m14nFinishGroup(shell,group){')
rep('if(!group.children.length)return;let rec=batchLocal(group);group.userData.m14nPanels=true;','if(!group.children.length)return;let rec=batchLocal(group);m14pPackGroup(group);group.userData.m14nPanels=true;')
rep('let p=o.geometry.attributes.position;for(let r of o.userData.m12Ranges){let b=new T.Box3();for(let j=r.start*3;j<r.end*3;j++)b.expandByPoint(V().fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld));','let p=o.geometry.attributes.position,ix=o.geometry.index;for(let r of o.userData.m12Ranges){let b=new T.Box3();for(let j=r.start*3;j<r.end*3;j++)b.expandByPoint(V().fromBufferAttribute(p,ix?ix.getX(j):j).applyMatrix4(o.matrixWorld));')
Path('Winter34-M14p-candidate.html').write_text(s)
