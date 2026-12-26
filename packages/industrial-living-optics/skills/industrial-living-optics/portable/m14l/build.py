from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1] if len(sys.argv)>1 else '../m14k/Winter29-M14k-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='5c544d5451a644be4ccf93e9cbe15f54b0416a31745d3d2022b80e3035828ed1';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
a=s.index('for(let side of [-1,1])for(let z of [-1.54,1.54]){let w=new T.Group();w.position.set(side*.91,.408,z);car.add(w);');e=s.index('// front + rear fascia',a);part=s[a:e];p=part.replace('w.position.set(side*.91,.408,z);car.add(w);mesh(tireGeo,rubber,w,0,0,0);','w.position.set(side*.91,.408,z);w.userData.m14lWheel={id:(side>0?2:0)+(z>0?1:0),x:side*.91,z};car.add(w);mesh(tireGeo,rubber,w,0,0,0).userData.m14lContactPart="tire";').replace('tr.rotation.x=a;}for(let j=0;j<8;j++)','tr.rotation.x=a;tr.userData.m14lContactPart="tread";}for(let j=0;j<8;j++)').replace('q.rotation.x=a;}}','q.rotation.x=a;q.userData.m14lContactPart="flake";}}');assert p.count('m14lContactPart')==3;s=s[:a]+p+s[e:]
a=s.index('function batchLocal(parent,omit=new Set())');e=s.index('const carDetailStats',a);part=s[a:e];p=part.replace('uv:[],m12:[]','uv:[],m12:[],m14l:[]').replace('for(let k=0;k<p.count;k++){g.p.push','if(o.userData.m14lContactPart&&o.parent.userData.m14lWheel&&parent===car){let w=o.parent.userData.m14lWheel;g.m14l.push({start:g.p.length/3,end:g.p.length/3+p.count,wheel:w.id,x:w.x,z:w.z,kind:o.userData.m14lContactPart});}for(let k=0;k<p.count;k++){g.p.push').replace('if(g.m12.length)m.userData.m12Ranges=g.m12;parent.add(m)','if(g.m12.length)m.userData.m12Ranges=g.m12;if(g.m14l.length)m.userData.m14lRanges=g.m14l;parent.add(m)');assert p!=part;s=s[:a]+p+s[e:]
rep('function finish(){makeLeakSteam();',Path('tire-contact.js').read_text()+'\n'+Path('tire-host.js').read_text()+'\nfunction finish(){makeLeakSteam();')
rep('m14hSnowbanks();m14kRepairRoadSeam();refreshSolidBoxes();','m14hSnowbanks();m14kRepairRoadSeam();m14lInit();refreshSolidBoxes();')
rep('car.position.copy(q);car.rotation.y=Math.atan2(-d.x,-d.z);\n // Remove the former courtyard','car.position.copy(q);car.rotation.y=Math.atan2(-d.x,-d.z);m14lApply(q,car.rotation.y);\n // Remove the former courtyard')
Path('Winter30-M14l-candidate.html').write_text(s)
