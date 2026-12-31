"""Prepare local workboard transitions; GitHub Contents API CAS is the durable authority."""
import argparse, copy, json, re, sys, uuid
from pathlib import Path
from datetime import datetime,timezone,timedelta
STATUS={"DONE","IN_PROGRESS","FREE","REVIEW","BLOCKED"}
def utc(s):
    v=datetime.fromisoformat(s.replace("Z","+00:00"))
    if v.utcoffset()!=timedelta(0): raise ValueError("timestamp must be UTC")
    return v
def ts(v):return v.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")
def validate(b):
    if b["schema_version"]!=1 or not isinstance(b["revision"],int) or b["revision"]<1:raise ValueError("schema/revision")
    utc(b["updated_utc"]); tasks=b["tasks"]; ids={t["id"]:t for t in tasks}
    if len(ids)!=len(tasks) or len({x["scope"] for x in tasks})!=len(tasks):raise ValueError("duplicate id/scope")
    for t in tasks:
        if t["status"] not in STATUS or not t["steps"] or not t["acceptance"]:raise ValueError("task contract")
        if t["status"] in {"IN_PROGRESS","REVIEW"}:
            if not t["owner"] or not t["branch"] or not t["claim_id"] or not t["lease_until"]:raise ValueError("missing claim")
            utc(t["lease_until"])
        if t["status"]=="DONE" and not t["evidence"]:raise ValueError("done without evidence")
        if t["status"]=="FREE" and any(t.get(k) for k in ("owner","branch","claim_id","lease_until")):raise ValueError("free task has claim")
        if any(d not in ids or d==t["id"] for d in t["dependencies"]):raise ValueError("unknown/self dependency")
    def walk(t,stack):
        if t in stack:raise ValueError("dependency cycle")
        for d in ids[t]["dependencies"]:walk(d,stack|{t})
    for k in ids:walk(k,set())
    return ids
def list_tasks(b,now):
    ids=validate(b)
    for t in b["tasks"]:
        blockers=[d for d in t["dependencies"] if ids[d]["status"]!="DONE"]
        status=t["status"]
        if status=="FREE" and blockers:status="WAIT_DEPENDENCIES"
        if status in {"IN_PROGRESS","REVIEW"} and utc(t["lease_until"])<now:status="STALE_REVIEW_REQUIRED"
        print(f'{status:22} {t["id"]:14} {t["owner"] or "-":12} {t["title"]}'+(" | ждёт "+", ".join(blockers) if blockers else ""))
def transition(b,expected,id,action,actor,now,branch=None,lease_hours=4,reason=None,evidence=None,claim=None):
    b=copy.deepcopy(b); ids=validate(b)
    if b["revision"]!=expected:raise ValueError("stale board revision; refetch")
    if id not in ids or not actor or now.tzinfo is None:raise ValueError("unknown task/actor/time")
    t=ids[id]; old=t["status"]; actor=actor.strip()
    if not actor:raise ValueError("empty actor")
    if action=="claim":
        if old!="FREE":raise ValueError("task not free; expired claims require explicit review/release")
        if any(ids[d]["status"]!="DONE" for d in t["dependencies"]):raise ValueError("dependencies incomplete")
        if not branch or not re.fullmatch(r"lab/astra-horror[-/][a-z0-9._/-]+",branch) or ".." in branch:raise ValueError("dedicated lab branch required")
        if any(x.get("branch")==branch and x["status"] in {"IN_PROGRESS","REVIEW"} for x in ids.values()):raise ValueError("branch already reserved")
        if not 0<lease_hours<=8:raise ValueError("lease limit")
        t.update(status="IN_PROGRESS",owner=actor,branch=branch,claim_id=str(uuid.uuid4()),lease_until=ts(now+timedelta(hours=lease_hours)),note=reason or "Claimed; implementation not proven.")
    elif action in {"renew","submit","block","release"}:
        if old not in {"IN_PROGRESS","REVIEW","BLOCKED"} or t["owner"]!=actor or claim!=t["claim_id"]:raise ValueError("actor/claim mismatch")
        if action=="renew":
            if old!="IN_PROGRESS" or utc(t["lease_until"])<now:raise ValueError("expired/non-active lease; review first")
            if not 0<lease_hours<=8:raise ValueError("lease limit")
            t["lease_until"]=ts(now+timedelta(hours=lease_hours))
        elif action=="submit":
            if old!="IN_PROGRESS" or utc(t["lease_until"])<now:raise ValueError("not active")
            if not evidence or not all(isinstance(e,dict) and e.get("uri") and e.get("note") for e in evidence):raise ValueError("evidence required")
            if not any(e.get("commit") and re.fullmatch(r"[0-9a-f]{40}",e["commit"]) for e in evidence):raise ValueError("immutable source commit required")
            t.update(status="REVIEW",evidence=evidence,note=reason or "Submitted for independent verification, not done.")
        elif action=="block":
            if not reason:raise ValueError("blocker rationale required")
            t.update(status="BLOCKED",note=reason)
        else:
            if not reason:raise ValueError("release reason required")
            t.update(status="FREE",owner=None,branch=None,claim_id=None,lease_until=None,note=reason)
    elif action in {"accept","reject","review-release"}:
        if actor==t["owner"] or not reason or claim!=t["claim_id"]:raise ValueError("independent review and exact claim required")
        if action=="review-release":
            if old not in {"IN_PROGRESS","REVIEW","BLOCKED"}:raise ValueError("no claim")
            if not t["lease_until"] or utc(t["lease_until"])>=now:raise ValueError("lease still active")
            t.update(status="FREE",owner=None,branch=None,claim_id=None,lease_until=None,note=reason)
        else:
            if old!="REVIEW":raise ValueError("only submitted proof can be reviewed")
            if action=="accept":
                if not evidence or not all(e.get("uri") and e.get("note") for e in evidence):raise ValueError("independent review evidence required")
                t.update(status="DONE",evidence=t["evidence"]+evidence,reviewer=actor,note=reason,lease_until=None)
            else:t.update(status="IN_PROGRESS",note=reason,lease_until=ts(now+timedelta(hours=4)))
    else:raise ValueError("unknown action")
    b["revision"]+=1;b["updated_utc"]=ts(now);validate(b);return b
def main():
    p=argparse.ArgumentParser();p.add_argument("board");p.add_argument("action",choices=["list","validate","claim","renew","submit","accept","reject","block","release","review-release"]);p.add_argument("--task");p.add_argument("--expected-revision",type=int);p.add_argument("--actor");p.add_argument("--branch");p.add_argument("--claim");p.add_argument("--lease-hours",type=float,default=4);p.add_argument("--reason");p.add_argument("--evidence");p.add_argument("--out");a=p.parse_args();b=json.loads(Path(a.board).read_text());now=datetime.now(timezone.utc)
    if a.action=="list":list_tasks(b,now)
    elif a.action=="validate":print("valid",len(validate(b)),"tasks",b["revision"])
    else:
        if not a.out or Path(a.out).resolve()==Path(a.board).resolve():raise ValueError("prepare separate candidate; no direct canonical write")
        ev=json.loads(Path(a.evidence).read_text()) if a.evidence else None
        x=transition(b,a.expected_revision,a.task,a.action,a.actor,now,a.branch,a.lease_hours,a.reason,ev,a.claim)
        Path(a.out).write_text(json.dumps(x,ensure_ascii=False,indent=2)+"\n")
if __name__=="__main__":main()
