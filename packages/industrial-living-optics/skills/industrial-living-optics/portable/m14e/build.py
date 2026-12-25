from pathlib import Path
import hashlib
b=Path('../m14d/Winter22-M14d-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='9a7d106dd6bc2f879d490034008a95dbafdc2840f023d3de551f404e1c573e9d';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function makeHouse(p,x,z,side,k){',Path('door-plan.js').read_text()+'\n'+Path('door-host.js').read_text()+'\nfunction makeHouse(p,x,z,side,k){')
a="iwB(g,frameFamilies[k%5],.3,.92,d/2+.035,.88,1.84,.14,'Дверь');for(let sign of [-1,1])iwB(g,frameFamilies[(k+1)%5],.3+sign*.46,.94,d/2+.045,.085,1.88,.12,'Деревянный дверной косяк');iwB(g,frameFamilies[(k+1)%5],.3,1.88,d/2+.045,1.02,.1,.12,'Деревянная дверная притолока');iwB(g,coSnow,.3,.09,d/2+.31,1.2,.16,.65,'Крыльцо');for(let j=0;j<4;j++)iwB(g,coRust,.3+j*.095-.14,.94,d/2+.112,.055,1.64,.02,'Планка двери');"
rep(a,"m14eBuildDoor(g,k,d);iwB(g,coSnow,.3,.09,d/2+.31,1.2,.16,.65,'Крыльцо');")
Path('Winter23-M14e-candidate.html').write_text(s)
