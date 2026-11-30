#!/usr/bin/env python3
"""Collect structured completion events, no network or external dependencies."""
import argparse, hashlib, json
from pathlib import Path
STATES = {"blocked", "failed", "unknown", "verified"}
REQUIRED = ("skill","target","operation","status","category","command","observed","next_step","acceptance","source")
def collect(root):
    tasks, errors = {}, []
    for path in sorted(Path(root).rglob("completion-events.jsonl")):
        if any(p in {".git","node_modules",".venv"} for p in path.parts): continue
        for n,line in enumerate(path.read_text(encoding="utf-8").splitlines(),1):
            if not line.strip(): continue
            try:
                e = json.loads(line)
                if not isinstance(e,dict) or any(not isinstance(e.get(k),str) or not e[k].strip() for k in REQUIRED): raise ValueError("missing required nonempty string")
                if e["status"] not in STATES: raise ValueError("invalid status")
                key = hashlib.sha256(json.dumps([e["skill"],e["target"],e["operation"]],ensure_ascii=False,separators=(",",":")).encode()).hexdigest()[:24]
                # One authoritative append-only log per skill. Duplicate owners are errors.
                origin = str(path.relative_to(root))
                old = tasks.get(key)
                if old and old["log"] != origin: raise ValueError("duplicate key across logs")
                if e["status"] == "verified" and (not isinstance(e.get("evidence"),str) or not e["evidence"].strip()): raise ValueError("verified without evidence")
                tasks[key] = {**e,"id":key,"marker":"completion-key:"+key,"log":origin,"line":n}
            except (ValueError,TypeError) as exc:
                errors.append({"file":str(path.relative_to(root)),"line":n,"error":str(exc)})
    return {"schema":"meta-completion/1","tasks":[v for _,v in sorted(tasks.items()) if v["status"]!="verified"],"verified":[v for _,v in sorted(tasks.items()) if v["status"]=="verified"],"errors":errors}
def main():
    p=argparse.ArgumentParser();p.add_argument("root",type=Path);p.add_argument("--out",type=Path,required=True);a=p.parse_args()
    if not a.root.is_dir(): p.error("root is not a directory")
    data=collect(a.root);a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("open=%d verified=%d invalid=%d"%(len(data["tasks"]),len(data["verified"]),len(data["errors"])))
    return 2 if data["errors"] else 0
if __name__=="__main__": raise SystemExit(main())
