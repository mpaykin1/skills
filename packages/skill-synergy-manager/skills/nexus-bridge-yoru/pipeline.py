"""Atlas Lithium candidate route. Never publishes or modifies source."""
import argparse, pathlib, tempfile, subprocess, sys, json, hashlib, os
HERE=pathlib.Path(__file__).resolve().parent
def run(*args):
    subprocess.run([str(x) for x in args],check=True)
def main():
    p=argparse.ArgumentParser()
    p.add_argument("source",type=pathlib.Path)
    p.add_argument("output",type=pathlib.Path)
    p.add_argument("--contacts",type=pathlib.Path,required=True)
    p.add_argument("--blender",default="blender")
    a=p.parse_args()
    src=a.source.resolve(); dst=a.output.resolve()
    if src==dst or dst.exists() or src.suffix.lower()!=".glb" or dst.suffix.lower()!=".glb": p.error("Distinct new GLB required")
    contacts=json.loads(a.contacts.read_text())
    if not isinstance(contacts,list) or not contacts or any(not isinstance(n,str) or not n for n in contacts): p.error("Explicit contact bones required")
    digest=hashlib.sha256(src.read_bytes()).digest()
    with tempfile.TemporaryDirectory() as temp:
        candidate=pathlib.Path(temp)/"candidate.glb"
        run("node",HERE/"compress_motion.mjs",src,candidate)
        run("node",HERE/"motion_parity.mjs",src,candidate,a.contacts.resolve())
        run(a.blender,"-b","--python-exit-code","1","--python",HERE/"sample_motion.py","--",src,candidate,"--contacts",*contacts)
        if hashlib.sha256(src.read_bytes()).digest()!=digest: raise RuntimeError("Source changed")
        data=candidate.read_bytes()
        if len(data)>=src.stat().st_size: raise RuntimeError("No reduction")
        with dst.open("xb") as f: f.write(data)
        print(json.dumps({"status":"candidate_only","bytes_before":src.stat().st_size,"bytes_after":len(data),"pending":["solid-motion-guard","visual parity","game decoder compatibility","META FINISH approval"]}))
if __name__=="__main__": main()
