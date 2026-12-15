import argparse, json, math, os, random, subprocess, uuid
from pathlib import Path
import xml.etree.ElementTree as E

VERSION = "1.1.6"
def generate(seed, out, exe):
    out = Path(out).resolve()
    out.mkdir(parents=True, exist_ok=False)
    rng = random.Random(seed)
    def uid(name): return "{" + str(uuid.uuid5(uuid.NAMESPACE_URL, f"meta-dust3d:{seed}:{name}")) + "}"
    root = E.Element("canvas", originX="0.33", originY="0.50", originZ="1.50")
    nodes, edges, parts, components = [E.SubElement(root, n) for n in ("nodes","edges","parts","components")]
    def chain(name, points, color):
        pid=uid(name)
        E.SubElement(parts,"part",id=pid,rounded="true",subdived="true",visible="true",disabled="false",locked="false",xMirrored="false",cutFace="Hexagon")
        E.SubElement(components,"component",id=uid(name+":component"),linkData=pid,linkDataType="partId",color=color,combineMode="Normal",expanded="false",smoothCutoffDegrees="180")
        for i,(x,y,z,r) in enumerate(points):
            E.SubElement(nodes,"node",id=uid(f"{name}:{i}"),partId=pid,x=f"{x:.6f}",y=f"{y:.6f}",z=f"{z:.6f}",radius=f"{r:.6f}")
            if i: E.SubElement(edges,"edge",id=uid(f"{name}:e{i}"),partId=pid,**{"from":uid(f"{name}:{i-1}"),"to":uid(f"{name}:{i}")})
    lean=rng.uniform(-.035,.035)
    chain("trunk",[(.33,.85,1.50,.045),(.32,.65,1.51,.039),(.34,.46,1.50,.030),(.33+lean,.27,1.52,.018),(.35+lean,.13,1.53,.007)],"#ff78634a")
    for i in range(5):
        a=i*math.tau/5+rng.uniform(-.2,.2)
        x,z=math.cos(a),math.sin(a)
        h=.43+i*.034
        chain(f"branch{i}",[(.33,h,1.50,.022),(.33+x*.095,h-.07,1.5+z*.095,.016),(.33+x*.18,h-.13,1.5+z*.18,.010),(.33+x*.23,h-.21,1.5+z*.23,.004)],"#ff8c7354")
    E.SubElement(root,"animations")
    xml=out/"nodes.xml"
    E.ElementTree(root).write(xml,encoding="utf-8",xml_declaration=True)
    ds3,obj,glb=[out/f"tree.{ext}" for ext in ("ds3","obj","glb")]
    subprocess.run([str(exe),"-paste-xml",str(xml),"-output",str(ds3),"-output",str(obj),"-output",str(glb)],check=True,timeout=180)
    for path in (ds3,obj,glb):
        if not path.is_file() or not path.stat().st_size: raise RuntimeError(f"Missing export: {path}")
    with obj.open(encoding="utf-8",errors="replace") as f:
        v=faces=0
        for line in f:
            v+=line.startswith("v "); faces+=line.startswith("f ")
    if not v or not faces: raise RuntimeError("Empty geometry")
    print(json.dumps({"seed":seed,"vertices":v,"faces":faces,"glb_bytes":glb.stat().st_size,"output":str(out)}),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--seed",type=int,default=17)
    p.add_argument("--out",required=True)
    p.add_argument("--exe",default=str(Path(os.environ.get("LOCALAPPDATA","."))/"META-Tools"/"Dust3D"/VERSION/"dust3d.exe"))
    a=p.parse_args()
    generate(a.seed,a.out,Path(a.exe).resolve())
