#!/usr/bin/env python3
"""Execute native compile-off/on pairs on exact private input, no network.
Keep raw captures/logs local. Report only the aggregate non-asset evidence."""
import argparse,pathlib,subprocess,sys
p=argparse.ArgumentParser()
p.add_argument("input_dir");p.add_argument("output_dir");p.add_argument("--build",default="build");p.add_argument("--pairs",type=int,default=6);p.add_argument("--iterations",type=int,default=24);p.add_argument("--cpu",type=int)
a=p.parse_args()
if not 3<=a.pairs<=12 or not 10<=a.iterations<=100:raise SystemExit("bounded sample count required")
src=pathlib.Path(a.input_dir).resolve();out=pathlib.Path(a.output_dir).resolve();out.mkdir(parents=True,exist_ok=False)
root=pathlib.Path(__file__).resolve().parent; build=pathlib.Path(a.build).resolve()
for pair in range(a.pairs):
 modes=("off","on") if pair%2==0 else ("on","off")
 for mode in modes:
  pref=out/f"paired-{pair}-{mode}"
  cp=[] if a.cpu is None else ["taskset","-c",str(a.cpu)]
  cmd=[sys.executable,str(root/"offline-run.py"),*cp,str(build/f"profile-{mode}"),str(src/"raw.bin"),str(src/"gzip.bin"),str(src/"base64.txt"),str(a.iterations),str(pref) if mode=="on" else "-"]
  with pref.with_suffix(".log").open("wb") as log:
   subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT,check=True)
print(subprocess.check_output([sys.executable,str(root/"summarize-capture.py"),str(out),str(a.pairs)],text=True))
