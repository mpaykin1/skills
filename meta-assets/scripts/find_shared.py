#!/usr/bin/env python3
"""Search META ASSETS repository indexes without running asset code."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("query", nargs="*", help="Keywords (all must match)")
parser.add_argument("--available", action="store_true", help="Only files matching their recorded Git blob")
args = parser.parse_args()
terms = [t.casefold() for t in args.query]
seen = set()
for catalog in ("meta-assets/shared-index.json", "meta-assets/source-index.json"):
    data = json.loads((ROOT / catalog).read_text(encoding="utf-8"))
    for item in data.get("records", []):
        rel = item.get("path", "")
        if not rel or rel in seen:
            continue
        seen.add(rel)
        haystack = json.dumps(item, ensure_ascii=False).casefold()
        if not all(t in haystack for t in terms):
            continue
        p = (ROOT / rel).resolve()
        status = "missing-or-unverified"
        if p.is_relative_to(ROOT) and p.is_file():
            raw = p.read_bytes()
            sha = hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()
            expected = item.get("git_blob_sha1")
            if expected and sha == expected:
                status = "exact"
            else:
                status = "changed-or-unverified"
        if args.available and status != "exact":
            continue
        print(json.dumps({"path": rel, "kind": item.get("kind"), "status": status, "approval": item.get("approval", data.get("approval", "candidate")), "execution": item.get("execution", "review-required")}, ensure_ascii=False))
