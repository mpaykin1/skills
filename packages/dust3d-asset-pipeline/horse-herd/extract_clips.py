import pathlib,sys,json,struct,base64,hashlib
from mathutils import Matrix
P=pathlib.Path(sys.argv[sys.argv.index("--")+1]).resolve()
# Reuse original sculpt/rig rest-pose code, without re-exporting the source GLB.
rig=pathlib.Path(__file__).with_name("rig_horses.py")
if not rig.exists():rig=P.parent/"rig_horses_v1.py"
exec(rig.read_text().split("rest=pose(0);")[0])
rest=pose(0)
raw=(P/"horse-rig.glb").read_bytes(); n=struct.unpack_from("<I",raw,12)[0];g=json.loads(raw[20:20+n]); buf=raw[28+n:]
def vals(i):
 a=g["accessors"][i];v=g["bufferViews"][a["bufferView"]];k={"SCALAR":1,"VEC3":3,"VEC4":4,"MAT4":16}[a["type"]]
 assert a["componentType"]==5126 and not a.get("sparse")
 off=v.get("byteOffset",0)+a.get("byteOffset",0);stride=v.get("byteStride",4*k)
 return [struct.unpack_from("<"+"f"*k,buf,off+j*stride) for j in range(a["count"])]
def flatten(m):return [m[r][c] for c in range(4) for r in range(4)]
def pack(v):return base64.b64encode(struct.pack("<"+"f"*len(v),*v)).decode()
skin=g["skins"][0];inv=vals(skin["inverseBindMatrices"])
nodes=g["nodes"];parents={child:i for i,n in enumerate(nodes) for child in n.get("children",[])}
out={"sha256":hashlib.sha256(raw).hexdigest(),"nodes":[],"parts":[],"clips":{}}
for i,n in enumerate(nodes):
 out["nodes"].append({"name":n.get("name",""),"parent":parents.get(i,-1),"t":n.get("translation",[0,0,0]),"r":n.get("rotation",[0,0,0,1]),"s":n.get("scale",[1,1,1]),**({"m":n["matrix"]} if "matrix" in n else {})})
for j,i in enumerate(skin["joints"]):
 name=nodes[i]["name"]
 if name not in rest:continue
 key,m=rest[name]; B=Matrix([[inv[j][c*4+r] for c in range(4)] for r in range(4)])@m
 out["parts"].append([i,key,name,flatten(B)])
for a in g["animations"]:
 clip={"duration":0,"channels":[],"times":[]};timeids={}
 for c in a["channels"]:
  s=a["samplers"][c["sampler"]]; ix=s["input"]; ts=[x[0] for x in vals(ix)]
  if ix not in timeids:timeids[ix]=len(clip["times"]);clip["times"].append(pack(ts))
  clip["duration"]=max(clip["duration"],ts[-1])
  interp=s.get("interpolation","LINEAR");assert interp in ("LINEAR","STEP","CUBICSPLINE")
  clip["channels"].append([c["target"]["node"],c["target"]["path"],interp,timeids[ix],pack([v for row in vals(s["output"]) for v in row])])
 out["clips"][a["name"]]=clip
(P/"clip-runtime.json").write_text(json.dumps(out,separators=(",",":")))
print("CLIP_RUNTIME",len(out["parts"]),[(n,len(c["channels"]),c["duration"]) for n,c in out["clips"].items()],(P/"clip-runtime.json").stat().st_size,flush=True)
