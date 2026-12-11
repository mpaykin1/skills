"""Native Dust3D quadruped candidate. Do not replace approved herd mesh."""
import argparse, pathlib, os, subprocess, uuid, json, struct, hashlib
from xml.etree import ElementTree as E
p=argparse.ArgumentParser();p.add_argument("--out",required=True,type=pathlib.Path);p.add_argument("--exe",type=pathlib.Path,default=pathlib.Path(os.environ.get("LOCALAPPDATA","."))/"META-Tools/Dust3D/1.1.6/dust3d.exe");a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
def uid(s):return "{"+str(uuid.uuid5(uuid.NAMESPACE_URL,"dust3d-native-horse-v1:"+str(s)))+"}"
root=E.Element("canvas",originX=".33",originY=".5",originZ="1.5",rigType="Quadruped")
ns,es,ps,cs,ans=[E.SubElement(root,k) for k in ("nodes","edges","parts","components","animations")]
def chain(name,points,bones,color="#ff97643d"):
 assert len(points)==len(bones)+1
 pid=uid(name);E.SubElement(ps,"part",id=pid,target="Model",rounded="true",subdived="true",visible="true",disabled="false",locked="false",xMirrored="false",cutFace="Hexagon")
 E.SubElement(cs,"component",id=uid(name+":c"),linkData=pid,linkDataType="partId",color=color,combineMode="Normal",expanded="false",smoothCutoffDegrees="180")
 for i,(x,y,z,r) in enumerate(points):
  E.SubElement(ns,"node",id=uid(name+str(i)),partId=pid,x=str(.33+x*.22),y=str(.5-y*.22),z=str(1.5+z*.22),radius=str(r*.22))
  if i:E.SubElement(es,"edge",id=uid(name+":e"+str(i)),partId=pid,boneName=bones[i-1],**{"from":uid(name+str(i-1)),"to":uid(name+str(i))})
chain("body",[(0,1.30,-.82,.25),(0,1.35,-.45,.38),(0,1.34,.04,.40),(0,1.40,.53,.32),(0,1.48,.72,.23)],["Pelvis","Spine","Chest","Chest"])
chain("neck",[(0,1.37,.50,.29),(0,1.79,.66,.22),(0,2.18,.81,.15),(0,2.28,.90,.14)],["Neck","Neck","Head"])
chain("head",[(0,2.22,.78,.17),(0,2.20,1.02,.19),(0,2.05,1.25,.13),(0,1.94,1.35,.10)],["Head","Head","Jaw"])
chain("tail",[(0,1.45,-.76,.12),(0,1.29,-1.05,.10),(.02,1.06,-1.25,.07),(.04,.85,-1.40,.025)],["TailBase","TailMid","TailTip"],"#ff412d20")
for side,sign in [("Left",1),("Right",-1)]:
 x=sign*.27
 chain("front"+side,[(x,1.45,.51,.16),(x,1.12,.55,.12),(x,.72,.57,.071),(x,.20,.53,.055),(x,.09,.62,.085)],["Front"+side+"UpperLeg","Front"+side+"UpperLeg","Front"+side+"LowerLeg","Front"+side+"Foot"])
 chain("back"+side,[(x,1.48,-.57,.22),(x,1.10,-.43,.17),(x,.71,-.70,.075),(x,.20,-.57,.055),(x,.09,-.47,.085)],["Back"+side+"UpperLeg","Back"+side+"UpperLeg","Back"+side+"LowerLeg","Back"+side+"Foot"])
 chain("ear"+side,[(sign*.12,2.30,.86,.057),(sign*.15,2.47,.86,.035),(sign*.15,2.54,.85,.012)],["Head","Head"])
for name in ["Run","Walk","Idle"]:E.SubElement(ans,"animation",id=uid(name),name=name,type="Quadruped"+name)
xml=out/"native-horse.xml";E.ElementTree(root).write(xml,encoding="utf-8",xml_declaration=True)
ds=out/"native-horse.ds3";obj=out/"native-horse.obj";glb=out/"native-horse.glb"
def run(args):subprocess.run([str(a.exe.resolve()),*map(str,args)],check=True,timeout=150)
# DS3 v1.0 is an XML archive: 10-digit absolute payload offset, then
# a manifest referencing the model.xml payload. Clipboard paste drops rigType
# and animations (Document::addFromSnapshot), so open as a document directly.
model=xml.read_bytes()
manifest=('<?xml version="1.0" encoding="UTF-8"?>\n<ds3>\n    <model name="model.xml" offset="0" size="%d"/>\n</ds3>\n'%len(model)).encode("utf-8")
prefix=b"\xd3=DUST3D 1.0 xml "
offset=len(prefix)+10+2+len(manifest)
ds.write_bytes(prefix+str(offset).zfill(10).encode()+b"\r\n"+manifest+model)
run([ds,"-output",obj,"-output",glb])
b=glb.read_bytes();n=struct.unpack_from("<I",b,12)[0];g=json.loads(b[20:20+n])
skin=g.get("skins",[]); clips=[(x.get("name"),len(x.get("channels",[]))) for x in g.get("animations",[])]
print("NATIVE",len(b),"skins",len(skin),"joints",[len(s["joints"]) for s in skin],"clips",clips,"sha256",hashlib.sha256(b).hexdigest(),flush=True)
assert skin and all("JOINTS_0" in q["attributes"] and "WEIGHTS_0" in q["attributes"] for m in g["meshes"] for q in m["primitives"]), "Native skin not exported"
assert any(name=="Run" and channels>0 for name,channels in clips),"Native run not exported"
