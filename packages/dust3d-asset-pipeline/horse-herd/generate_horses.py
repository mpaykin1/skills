import os, uuid, subprocess, json, pathlib, math, concurrent.futures, hashlib, base64, struct
from xml.etree import ElementTree as E
import argparse
ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=pathlib.Path);ap.add_argument('--exe',type=pathlib.Path,default=pathlib.Path(os.environ.get('LOCALAPPDATA','.'))/'META-Tools/Dust3D/1.1.6/dust3d.exe');a=ap.parse_args()
P=a.out.resolve()
P.mkdir(parents=True,exist_ok=False)
exe=a.exe.resolve()
assert exe.is_file()
# Coordinates: lateral, height, longitudinal; positive longitudinal = horse forward.
# All contours are explicitly sculpted as tapered node chains.
shapes={
 'body':[(0,0,-.78,.23),(0,.025,-.43,.40),(0,-.035,.04,.43),(0,.025,.46,.36),(0,.09,.72,.23)],
 'neck':[(0,-.48,-.17,.30),(0,-.12,-.06,.24),(0,.23,.05,.17),(0,.47,.19,.12)],
 'head':[(0,.17,-.32,.18),(0,.14,-.07,.21),(0,-.015,.17,.15),(0,-.19,.40,.11)],
 'frontUpper':[(0,.35,0,.14),(0,.13,.025,.13),(0,-.13,-.025,.085),(0,-.36,0,.065)],
 'hindUpper':[(0,.36,-.04,.22),(0,.15,.075,.19),(0,-.11,.12,.12),(0,-.34,0,.075)],
 'shin':[(0,.32,0,.067),(0,.12,-.012,.049),(0,-.12,.015,.043),(0,-.32,.025,.051)],
 'hoof':[(0,.09,-.035,.075),(0,-.065,.025,.085)],
 'ear':[(0,-.12,0,.055),(0,.025,.012,.041),(0,.16,.005,.012)],
 'hair':[(0,.22,0,.105),(0,.04,-.06,.085),(0,-.18,-.12,.06),(0,-.37,-.15,.025)],
 'trunk':[(0,-.75,0,.11),(.025,-.25,.01,.096),(-.035,.24,.025,.075),(.045,.73,-.012,.055)],
 'branch':[(0,-.44,0,.085),(.02,-.08,.045,.07),(-.045,.24,.025,.042),(.01,.48,.06,.013)]
}
def gen(item):
 name,pts=item; out=P/name;out.mkdir()
 def uid(n):return '{'+str(uuid.uuid5(uuid.NAMESPACE_URL,'meta-horse-v1:'+name+':'+str(n)))+'}'
 root=E.Element('canvas',originX='.33',originY='.5',originZ='1.5')
 ns,es,ps,cs=[E.SubElement(root,k) for k in ('nodes','edges','parts','components')]
 pid=uid('part')
 E.SubElement(ps,'part',id=pid,rounded='true',subdived='true',visible='true',disabled='false',locked='false',xMirrored='false',cutFace='Hexagon',deformWidth='1.0',deformThickness='1.0')
 E.SubElement(cs,'component',id=uid('component'),linkData=pid,linkDataType='partId',color='#ffb58d68',combineMode='Normal',expanded='false',smoothCutoffDegrees='180')
 for i,(x,y,z,r) in enumerate(pts):
  E.SubElement(ns,'node',id=uid(i),partId=pid,x=str(.33+x*.25),y=str(.5-y*.25),z=str(1.5+z*.25),radius=str(r*.25))
  if i:E.SubElement(es,'edge',id=uid('edge'+str(i)),partId=pid,**{'from':uid(i-1),'to':uid(i)})
 E.SubElement(root,'animations')
 xml=out/'nodes.xml';E.ElementTree(root).write(xml,encoding='utf-8',xml_declaration=True)
 obj=out/'model.obj';ds=out/'model.ds3';glb=out/'model.glb'
 subprocess.run([str(exe),'-paste-xml',str(xml),'-output',str(ds),'-output',str(obj),'-output',str(glb)],check=True,timeout=90,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 assert all(x.is_file() and x.stat().st_size>0 for x in [obj,ds,glb])
 vv=[];ff=[]
 for line in obj.read_text().splitlines():
  a=line.split()
  if not a:continue
  if a[0]=='v': vv.append([float(x) for x in a[1:4]])
  if a[0]=='f':
   f=[int(x.split('/')[0])-1 for x in a[1:]]
   for j in range(1,len(f)-1):ff.extend([f[0],f[j],f[j+1]])
 assert len(vv)>10 and len(ff)>30 and max(ff)<len(vv)
 lo=[min(v[k] for v in vv) for k in range(3)];hi=[max(v[k] for v in vv) for k in range(3)]
 # normalized signed 16-bit, plus bounds preserve original shape
 v=[round((x-(hi[k]+lo[k])/2)*32760/max((hi[k]-lo[k])/2,1e-9)) for row in vv for k,x in enumerate(row)]
 enc=lambda fmt,arr:base64.b64encode(struct.pack('<'+fmt*len(arr),*arr)).decode()
 print(name,len(vv),len(ff)//3,lo,hi,flush=True)
 return name,{'v':enc('h',v),'i':enc('H',ff),'size':[hi[k]-lo[k] for k in range(3)],'sha':hashlib.sha256(obj.read_bytes()).hexdigest()}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 data=dict(pool.map(gen,shapes.items()))
(P/'meshes.json').write_text(json.dumps(data,separators=(',',':')))
print('DONE', (P/'meshes.json').stat().st_size,flush=True)
