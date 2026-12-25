#!/usr/bin/env python3
"""Read-only roadmap selector. No claims or writes; use canonical META FINISH."""
import json, sys
from pathlib import Path
from datetime import datetime, timezone
roadmap=json.loads(Path(__file__).with_name("ROADMAP.json").read_text())
if len(sys.argv)!=2:
    sys.exit("Usage: python3 next_step.py fresh-canonical-TASKS.json")
ledger=json.loads(Path(sys.argv[1]).read_text())
if ledger.get("schema")!=1 or not isinstance(ledger.get("revision"),int) or not isinstance(ledger.get("tasks"),list):
    sys.exit("Invalid canonical ledger")
records={t["id"]:t for t in ledger["tasks"]}
if len(records)!=len(ledger["tasks"]): sys.exit("Duplicate ledger IDs")
tasks=roadmap["tasks"]
missing=[t["id"] for t in tasks if t["id"] not in records]
if missing:
    print(json.dumps({"action":"reconcile_via_meta_finish","missing":missing,"first_unregistered":missing[0],"execution_authorized":False},ensure_ascii=False)); sys.exit(0)
def done(key):
    r=records[key]
    return r.get("status")=="done" and bool(r.get("result")) and bool(r.get("verification"))
ready=[]
for task in sorted(tasks,key=lambda t:(t["priority"],t["id"])):
    r=records[task["id"]]
    if done(task["id"]): continue
    if r.get("status") not in ("ready","discovered"): continue
    if r.get("owner") or r.get("leaseUntil") or r.get("blocker"): continue
    if all(done(d) for d in set(task["dependencies"])|set(r.get("dependencies",[]))) and r.get("status")=="ready":
        ready.append(task)
print(json.dumps({"action":"review_and_claim_via_meta_finish" if ready else "reconcile_or_resolve_blockers","next":ready[0] if ready else None,"verified_done":sum(done(t["id"]) for t in tasks),"total":len(tasks),"ledger_revision":ledger["revision"],"execution_authorized":False},ensure_ascii=False))
