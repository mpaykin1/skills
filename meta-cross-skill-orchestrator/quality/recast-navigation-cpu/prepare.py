"""Rebuild the actual owner A02 fixture export only; no production game edit.

The generated temporary module preserves relative imports and is deleted after
the export. Supply the exact source fixture directory reconstructed from #432 /
#447. The original source is never replaced.
"""
import argparse, hashlib, pathlib, subprocess, tempfile, os
p=argparse.ArgumentParser();p.add_argument("fixture_dir",type=pathlib.Path);args=p.parse_args()
root=args.fixture_dir.resolve()
source_hashes={
 "test-current-combined.mjs":"f8ce0881b36c9a1d5c2fc96c8070b91f643b91e924240a6a398d76037d30b099",
 "intrados-depth-source.mjs":"0dc1b6e26df9185b3ab614f6cbc935c540ca4c891108e707c095831395d5e461",
 "capital-profile-source.mjs":"e973010693f8367aca178f3eac54dc469511e6bcee66e49d29f61dea255d0b6d",
 "quay-remnants-source.mjs":"2f25575765fc16823b170d3400cd7c4ba168b7de3785e500b23cbbde2b3892c7",
 "cornice-seat-source.mjs":"2fd8e7ad18c40a69ccc25667c723c4e34033df86b0eba0b87f60ccbb652be70d",
 "city-pane-thickness-source.mjs":"2cd1a97cea18696c55774b31ad4854de533415a45c664fd8a5c1a8920d731511"
}
for path,sha in source_hashes.items():
 if hashlib.sha256((root/path).read_bytes()).hexdigest()!=sha:
  raise SystemExit("wrong exact source: "+path)
source=(root/"test-current-combined.mjs").read_text()
boundary="const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))"
if source.count(boundary)!=1:raise SystemExit("fixture boundary changed")
tail=pathlib.Path(__file__).with_name("export-tail.part").read_text()
pathlib.Path("/tmp/meta-recast-a02").mkdir(parents=True,exist_ok=True)
fd,name=tempfile.mkstemp(prefix="recast-native-source-",suffix=".mjs",dir=root)
try:
 with os.fdopen(fd,"w") as f:f.write(source.split(boundary,1)[0]+tail)
 subprocess.run(["node",name],cwd=root,check=True)
finally:pathlib.Path(name).unlink(missing_ok=True)
