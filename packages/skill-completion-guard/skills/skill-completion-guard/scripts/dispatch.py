#!/usr/bin/env python3
"""Plan Codex dispatch from validated queue; optional single explicitly reviewed GH write."""
import argparse, hashlib, json, os, re, shutil, subprocess
from pathlib import Path
from oss_pipeline import SCHEMA
REPO="mpaykin1/skills"
KEY=re.compile(r"completion-key:([0-9a-f]{24})")
FIELDS=("skill","target","operation","category","observed","next_step","acceptance","source")
def checked_queue(path):
    from jsonschema import Draft202012Validator
    data=json.loads(path.read_text(encoding="utf-8"))
    if data.get("schema")!="meta-completion/1" or data.get("errors")!=[] or not isinstance(data.get("tasks"),list):
        raise ValueError("invalid or incomplete queue")
    v=Draft202012Validator(SCHEMA); result={}
    for t in data["tasks"]:
        if not v.is_valid(t) or t["status"]=="verified": raise ValueError("invalid open task")
        k=hashlib.sha256(json.dumps([t["skill"],t["target"],t["operation"]],ensure_ascii=False,separators=(",",":")).encode()).hexdigest()[:24]
        if t.get("id")!=k or t.get("marker")!="completion-key:"+k or k in result: raise ValueError("invalid or duplicate key")
        result[k]=t
    return result
def gh(args,payload=None):
    if not shutil.which("gh"): raise RuntimeError("GitHub CLI unavailable")
    env={**os.environ,"GH_PROMPT_DISABLED":"1","GH_NO_UPDATE_NOTIFIER":"1","GH_PAGER":"cat"}
    p=subprocess.run(["gh","api","--hostname","github.com",*args],input=payload,capture_output=True,text=True,timeout=90,env=env)
    if p.returncode: raise RuntimeError("GitHub CLI operation failed; inspect locally; do not retry writes")
    return json.loads(p.stdout)
def inventory():
    pages=gh(["--paginate","--slurp",f"repos/{REPO}/issues?state=all&per_page=100"])
    if not isinstance(pages,list) or any(not isinstance(p,list) for p in pages): raise ValueError("incomplete issue inventory")
    return [i for page in pages for i in page if "pull_request" not in i]
def plan(tasks, issues):
    index={}
    if not isinstance(issues,list): raise ValueError("invalid issue inventory")
    seen=set()
    for i in issues:
        n=i.get("number",i.get("issue_number")); state=i.get("state")
        if not isinstance(n,int) or n in seen or state not in {"open","closed"}: raise ValueError("invalid issue record")
        seen.add(n)
        for line in set((i.get("body") or "").splitlines()):
            m=KEY.fullmatch(line)
            if m: index.setdefault(m.group(1),[]).append((n,state))
    rows=[]
    for k,t in sorted(tasks.items()):
        matches=index.get(k,[])
        action="review_new" if not matches else "conflict" if len(matches)>1 else "reuse" if matches[0][1]=="open" else "review_regression"
        rows.append({"id":k,"skill":t["skill"],"target":t["target"],"action":action,"issues":[n for n,_ in matches]})
    return rows
def payload(task):
    # A conservative secondary filter, not a substitute for human/publication review.
    risky=re.compile(r"(?i)(gh[pousr]_[a-z0-9]+|github_pat_[a-z0-9_]+|bearer\s+\S+|-----BEGIN .*PRIVATE KEY|(?:password|secret|token|api[_-]?key)\s*[:=]\s*\S+|https?://[^/\s]+@)")
    fields=[task[k] for k in FIELDS]
    if any(len(x)>4000 or risky.search(x) or "\x00" in x or "completion-key:" in x for x in fields): raise ValueError("public task requires redaction")
    title="[Codex] "+task["skill"]+": "+task["target"]
    if "\n" in title or "\r" in title or len(title)>200: raise ValueError("invalid title")
    body="\n\n".join(k+": "+task[k] for k in FIELDS)+"\n\n"+task["marker"]
    return {"title":title,"body":body}
def main():
    p=argparse.ArgumentParser()
    p.add_argument("queue",type=Path);p.add_argument("--out",type=Path,required=True)
    mode=p.add_mutually_exclusive_group(required=True);mode.add_argument("--snapshot",type=Path);mode.add_argument("--live",action="store_true")
    p.add_argument("--apply",metavar="REVIEWED_KEY")
    a=p.parse_args()
    if a.apply and not a.live: p.error("writes require fresh live inventory")
    if a.out.resolve()==a.queue.resolve() or (a.snapshot and a.out.resolve()==a.snapshot.resolve()): p.error("output must be separate")
    a.out.parent.mkdir(parents=True,exist_ok=True)
    if a.out.exists(): p.error("use a fresh output path")
    tasks=checked_queue(a.queue)
    issues=inventory() if a.live else json.loads(a.snapshot.read_text(encoding="utf-8"))
    rows=plan(tasks,issues)
    report={"schema":"meta-dispatch/1","source":"live" if a.live else "snapshot","rows":rows,"write":"not_requested"}
    a.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    if a.apply:
        # Caller must be the sole authorized dispatcher across environments.
        lock=a.queue.parent/".completion-dispatch.lock"
        try: fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
        except FileExistsError: raise RuntimeError("dispatcher lock exists; reconcile before retry")
        try:
            os.close(fd)
            current=plan(tasks,inventory())
            row=next((r for r in current if r["id"]==a.apply),None)
            if any(r["action"]=="conflict" for r in current): raise ValueError("duplicate markers must be reconciled first")
            if not row or row["action"]!="review_new": raise ValueError("not an eligible new reviewed task")
            body=payload(tasks[a.apply])
            pending=a.queue.parent/(".dispatch-uncertain-"+a.apply)
            try: pending_fd=os.open(pending,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
            except FileExistsError: raise RuntimeError("prior write uncertain; reconcile manually with GitHub before clearing marker")
            os.close(pending_fd)
            report["write"]="uncertain";a.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            created=gh(["--method","POST",f"repos/{REPO}/issues","--input","-"],json.dumps(body))
            if not isinstance(created.get("number"),int): raise RuntimeError("unconfirmed write; reconcile inventory")
            report["write"]="created";report["issue"]=created["number"]
            a.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            pending.unlink()
        finally: lock.unlink()
    return 2 if any(r["action"]=="conflict" for r in rows) else 0
if __name__=="__main__": raise SystemExit(main())
