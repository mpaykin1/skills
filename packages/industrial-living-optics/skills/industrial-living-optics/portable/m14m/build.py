from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1]).read_bytes();assert hashlib.sha256(b).hexdigest()=='cca4cc30340a3ac965c85f5d3a87ab0153e9f1c82381cb4927aae0175b74e486';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function industrialShell(g,i){',Path('roof-material.js').read_text()+'\n'+Path('roof-host.js').read_text()+'\nfunction industrialShell(g,i){')
rep('let r=colBox(shell,(i%2===0?coPaint:coRust),cx+side*w*.25,h+.10+.035*Math.sin(k*2.1+side),cz2,panelW,.14,bay-.11,\'Старый лист кровли с неровным краем\');r.rotation.z=side*(i===1?-.035:-.075);','let r=colBox(shell,m14mRoofMat(i%2===0?\'paint\':\'rust\'),cx+side*w*.25,h+.10+.035*Math.sin(k*2.1+side),cz2,panelW,.14,bay-.11,\'Старый лист кровли с неровным краем\');r.rotation.z=side*(i===1?-.035:-.075);m14mRecord(r,i,k,side);')
rep('if(parent.userData.inspectParts&&o.userData.pickName&&p.count%3===0)','if((parent.userData.inspectParts||o.material.userData.m14mRoof)&&o.userData.pickName&&p.count%3===0)')
Path('Winter31-M14m-candidate.html').write_text(s)
