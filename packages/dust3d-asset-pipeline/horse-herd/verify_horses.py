"""Fail-closed source geometry validation and autonomous HTML packaging."""
import argparse, pathlib, hashlib, json, struct, base64, math, re
KEYS={"body","neck","head","frontUpper","hindUpper","shin","hoof","ear","hair","trunk","branch"}
def read_mesh(path):
    vv=[];ff=[]
    for line in path.read_text().splitlines():
        a=line.split()
        if not a:continue
        if a[0]=="v": vv.append([float(x) for x in a[1:4]])
        elif a[0]=="f":
            face=[int(x.split("/")[0])-1 for x in a[1:]]
            for j in range(1,len(face)-1):ff.extend([face[0],face[j],face[j+1]])
    assert vv and ff and min(ff)>=0 and max(ff)<len(vv)
    assert all(math.isfinite(x) for v in vv for x in v)
    lo=[min(v[k] for v in vv) for k in range(3)];hi=[max(v[k] for v in vv) for k in range(3)]
    v=[round((x-(hi[k]+lo[k])/2)*32760/max((hi[k]-lo[k])/2,1e-9)) for row in vv for k,x in enumerate(row)]
    enc=lambda fmt,arr:base64.b64encode(struct.pack("<"+fmt*len(arr),*arr)).decode()
    return {"v":enc("h",v),"i":enc("H",ff),"size":[hi[k]-lo[k] for k in range(3)],"sha":hashlib.sha256(path.read_bytes()).hexdigest()}
def gltf(path):
    b=path.read_bytes();magic,version,total,n,typ=struct.unpack_from("<4sIIII",b)
    assert magic==b"glTF" and version==2 and total==len(b) and typ==0x4e4f534a
    return json.loads(b[20:20+n])
def verify(source,html,rig=False):
    data=json.loads((source/"meshes.json").read_text())
    assert set(data)==KEYS
    for k in sorted(KEYS):
        p=source/k
        for name in ["nodes.xml","model.ds3","model.obj","model.glb"]:assert (p/name).stat().st_size>0
        assert (p/"model.obj").read_text().startswith("# Dust3D")
        assert gltf(p/"model.glb").get("meshes")
        assert read_mesh(p/"model.obj")==data[k],f"Geometry mismatch: {k}"
    m=re.search(r"const SOURCE=(\{[^\n]+\});",html)
    assert m and json.loads(m[1])==data,"Embedded mesh differs from actual Dust3D exports"
    assert not re.search(r"<script[^>]+src=|<link[^>]+href=",html,re.I),"External dependency"
    assert "function horse(" in html and "requestAnimationFrame(loop)" in html
    if rig:
        g=gltf(source/"horse-rig.glb")
        assert len(g.get("skins",[]))==1 and len(g["skins"][0]["joints"])==26
        clips={a["name"]:a for a in g.get("animations",[])}
        assert {"Gallop","Jump"}<=clips.keys()
        for name in ("Gallop","Jump"):
            a=clips[name];assert len(a["channels"])>=24
            assert len({c["target"]["node"] for c in a["channels"]})>=12
    return len(data)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("source",type=pathlib.Path);p.add_argument("template",type=pathlib.Path);p.add_argument("--out",type=pathlib.Path);p.add_argument("--rig",action="store_true");a=p.parse_args()
    html=a.template.read_text(encoding="utf-8")
    if a.out:
        assert not a.out.exists(),"Refuse overwrite"
        raw=(a.source/"meshes.json").read_text()
        html,n=re.subn(r"const SOURCE=\{[^\n]+\};",lambda m:"const SOURCE="+raw+";",html,count=1)
        assert n==1
    count=verify(a.source,html,a.rig)
    if a.out:a.out.write_text(html,encoding="utf-8")
    print("Verified source mesh correspondence:",count,"; rig metadata:",a.rig)
