#!/usr/bin/env python3
"""Rebuild Voxel Atmosphere's original authored starter, without touching the source example."""
import argparse
import pathlib
import subprocess
import sys
root=pathlib.Path(__file__).resolve().parents[1]
skill=root/"packages"/"voxel-atmosphere-engine"/"skills"/"voxel-atmosphere-engine"
parser=argparse.ArgumentParser()
parser.add_argument("--out",type=pathlib.Path,required=True)
parser.add_argument("--seed",type=int,default=214)
parser.add_argument("--vendor-quarks",action="store_true")
args=parser.parse_args()
out=args.out.resolve()
if out.exists() and (not out.is_dir() or any(out.iterdir())):
    raise SystemExit("Output must be empty; existing assets are protected.")
subprocess.run([sys.executable,str(skill/"scripts/create_game.py"),"--out",str(out),"--seed",str(args.seed)],check=True)
for name in ("night_forest.glb","moon_gate.glb","moon_crystals.glb","moon_gate_pixelorama_animated.glb","moon_crystals_pixelorama_animated.glb"):
    p=out/"assets"/name
    if not p.is_file() or p.open("rb").read(4)!=b"glTF": raise SystemExit("Missing or invalid GLB: "+str(p))
if args.vendor_quarks:
    subprocess.run([sys.executable,str(skill/"scripts/vendor_quarks.py"),"--game",str(out)],check=True)
    if not (out/"fx/vendor/three.quarks.esm.js").is_file(): raise SystemExit("Missing Quarks bundle")
print("Generated starter assets. Browser execution and original asset parity are not established.")
