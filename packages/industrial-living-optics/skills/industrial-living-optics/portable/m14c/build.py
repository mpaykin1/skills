from pathlib import Path
import hashlib
b=Path('../m14b/Winter20-M14b-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='2acccc48e3e7c33b8227009e9e7100b1df387634dcfdad49620785f89a330aa8'
s=b.decode();a='function tree(x,z,h){let g=new T.Group();';assert s.count(a)==1;s=s.replace(a,Path('branch-growth.js').read_text()+'\n'+a,1)
a='g.position.set(x,0,z);S.add(g);const trunkPts=';assert s.count(a)==1;s=s.replace(a,'g.position.set(x,0,z);S.add(g);g.userData.m14cAnchors=[];const trunkPts=',1)
a='rod(g,bark,base,middle,.08,.052);rod(g,bark,middle,end,.052,.018);';assert s.count(a)==1;s=s.replace(a,a+'g.userData.m14cAnchors.push({m:middle.toArray(),b:end.toArray()});',1)
a='function prepareWind(group,omit){';assert s.count(a)==1;s=s.replace(a,Path('branch-host.js').read_text()+'\nm14cEnrichTrees();\n'+a,1)
Path('Winter21-M14c-candidate.html').write_text(s)
