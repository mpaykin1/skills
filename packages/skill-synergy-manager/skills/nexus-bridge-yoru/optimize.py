#!/usr/bin/env python3
"""Conservative static GLB candidate adapter. Never publishes or modifies source."""
import argparse, hashlib, json, os, pathlib, subprocess, tempfile, shutil
ROOT = pathlib.Path(__file__).resolve().parents[4]
CLI = ROOT / "integrations/yoru-skillvault/vendor/use-3d-software/scripts/mesh_gltf.mjs"
def run(*args):
    return json.loads(subprocess.check_output(["node", str(CLI), *map(str,args)], text=True, timeout=600))
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    p=argparse.ArgumentParser()
    p.add_argument("source",type=pathlib.Path)
    p.add_argument("candidate",type=pathlib.Path)
    p.add_argument("--ratio",type=float,default=.8)
    p.add_argument("--max-deviation",type=float,default=.25)
    a=p.parse_args()
    src,out=a.source.resolve(),a.candidate.resolve()
    if src.suffix.lower()!=".glb" or out.suffix.lower()!=".glb" or src==out or out.exists():
        p.error("Use an existing source GLB and a distinct new candidate GLB")
    if not 0<a.ratio<1 or not 0<a.max_deviation<=1:
        p.error("Invalid quality budget")
    if not os.environ.get("MESH_PREP_NODE_DEPS"):
        p.error("Set MESH_PREP_NODE_DEPS to installed upstream dependencies")
    original=digest(src)
    before=run("inspect",src)
    if before["skins"] or before["animations"] or before["morph_targets"]:
        p.error("Animated assets require separate Hero Animator parity adapter")
    if run("validate",src)["errors"]:
        p.error("Invalid source GLB")
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        candidate=pathlib.Path(tmp)/"candidate.glb"
        result=run("simplify",src,candidate,a.ratio,.01,"geometry",a.max_deviation)
        after=run("inspect",candidate)
        if result.get("within_budget") is not True or run("validate",candidate)["errors"]:
            raise RuntimeError("Geometry budget or validation failed")
        for k in ("meshes","primitives","materials","textures","skins","animations","morph_targets","primitives_without_uv","primitives_without_normals"):
            if before[k]!=after[k]:
                raise RuntimeError("Asset contract changed: "+k)
        if after["triangles"]>=before["triangles"] or candidate.stat().st_size>=src.stat().st_size or digest(src)!=original:
            raise RuntimeError("No improvement or source changed")
        with out.open("xb") as target, candidate.open("rb") as source:
            shutil.copyfileobj(source,target)
    print(json.dumps({"status":"candidate_only","source_sha256":original,"candidate_sha256":digest(out),"before":before,"after":after,"simplification":result,"next":"Atlas Lithium visual parity and META FINISH approval"}))
if __name__=="__main__":
    main()
