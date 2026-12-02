#!/usr/bin/env python3
"""Read-only release parity gate. Supply extracted, authorized current archives."""
import argparse, hashlib, json
from pathlib import Path
def sha(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""): h.update(chunk)
    return h.hexdigest()
def safe_file(root, rel):
    p=root/rel
    if not p.resolve().is_relative_to(root.resolve()) or p.is_symlink():
        raise ValueError("Unsafe path: "+rel)
    return p
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--repo",type=Path,default=Path.cwd())
    ap.add_argument("--archives",type=Path,required=True,help="Extracted current releases at <name>/<release_id>/")
    args=ap.parse_args()
    inventory=[]
    for f in sorted((args.repo/"release-sync").glob("inventory-*.json")):
        inventory.extend(json.loads(f.read_text()))
    catalog=json.loads((args.repo/"catalog.json").read_text())["packages"]
    expected={x["name"]:(x["version"],x["current_release_id"]) for x in catalog}
    observed={x["name"]:(x["version"],x["release"]) for x in inventory}
    if not inventory or len(observed)!=len(inventory) or observed!=expected:
        raise SystemExit("Inventory/catalog release mismatch")
    missing=changed=unverified=matched=caches=0
    for item in inventory:
        for f in item["files"]:
            rel=f["path"]
            if "__pycache__/" in rel or rel.endswith(".pyc"):
                caches+=1;continue
            source=safe_file(args.archives/item["name"]/item["release"],rel)
            target=safe_file(args.repo/"packages"/item["name"],rel)
            if not target.is_file():
                missing+=1;print("MISSING",item["name"],rel)
            elif not source.is_file():
                unverified+=1;print("NO_ARCHIVE",item["name"],rel)
            elif source.stat().st_size!=f["size_bytes"] or sha(source)!=sha(target):
                changed+=1;print("DIFFERENT",item["name"],rel)
            else:
                matched+=1
    print(json.dumps(dict(matched=matched,missing=missing,different=changed,unverified=unverified,generated_cache=caches)))
    return int(bool(missing or changed or unverified))
if __name__=="__main__":
    raise SystemExit(main())
