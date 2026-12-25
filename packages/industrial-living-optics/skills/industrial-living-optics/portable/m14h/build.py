from pathlib import Path
import hashlib
b=Path('../m14g/Winter25-M14g-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='f7f2f3f12b4b014932bf1301424228f750e549c0946e332958d97876d0549ca6';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function finish(){makeLeakSteam();',Path('snowbank.js').read_text()+'\n'+Path('snow-host.js').read_text()+'\nfunction finish(){makeLeakSteam();')
rep('refreshSolidBoxes();m14bTerrain();mobile.collisionAudit=routeCheck();','refreshSolidBoxes();m14bTerrain();m14hSnowbanks();refreshSolidBoxes();mobile.collisionAudit=routeCheck();')
rep("world.updateMatrixWorld(true);world.traverse(o=>{let n=o.userData?.pickName||'';", "world.updateMatrixWorld(true);world.traverse(o=>{if(o.userData.m14hSnowbank){for(let r of o.userData.m12Ranges){let b=r.box.clone().applyMatrix4(o.matrixWorld);add(r.name,b.getCenter(V()).toArray(),b.getSize(V()).toArray(),'snowbank');}}let n=o.userData?.pickName||'';")
rep("let r=m12Range(o.userData.m12Ranges,h.faceIndex,o.geometry.attributes.position.count/3);","let r=m12Range(o.userData.m12Ranges,h.faceIndex,(o.geometry.index?.count??o.geometry.attributes.position.count)/3);")
rep("for(let k of ['position','normal','uv']){let a=o.geometry.attributes[k];if(a){let n=a.itemSize;g.setAttribute(k,new T.BufferAttribute(a.array.slice(d.start*3*n,d.end*3*n),n,a.normalized));}}", "for(let k of ['position','normal','uv','color']){let a=o.geometry.attributes[k];if(a){let n=a.itemSize,ix=o.geometry.index;if(!ix){g.setAttribute(k,new T.BufferAttribute(a.array.slice(d.start*3*n,d.end*3*n),n,a.normalized));}else{let out=new a.array.constructor((d.end-d.start)*3*n);for(let j=d.start*3;j<d.end*3;j++){let id=ix.getX(j);for(let v=0;v<n;v++)out[(j-d.start*3)*n+v]=a.array[id*n+v];}g.setAttribute(k,new T.BufferAttribute(out,n,a.normalized));}}}")
Path('Winter26-M14h-candidate.html').write_text(s)
