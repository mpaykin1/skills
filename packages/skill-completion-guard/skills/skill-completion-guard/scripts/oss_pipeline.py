#!/usr/bin/env python3
"""Read-only OSS discovery/validation; only structured, reviewed events enter the queue."""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path
from dependency_retry import dependency_graph, retry_probe
PATTERN = r"TODO|FIXME|HACK|EAI_AGAIN|ENOTFOUND|Could not resolve host|not installed|not verified|blocked|не удалось|не проверено|не установ"
SCHEMA = {"type":"object","required":["skill","target","operation","status","category","command","observed","next_step","acceptance","source"],"properties":{k:{"type":"string","minLength":1,"pattern":r"\S"} for k in ("skill","target","operation","command","observed","next_step","acceptance","source","evidence")}}
SCHEMA["properties"].update(status={"enum":["blocked","failed","unknown","verified"]},category={"enum":["dns","network","tls","permission","dependency","build","runtime","timeout","resource","license","publication","integration","verification","other"]})
SCHEMA["if"]={"properties":{"status":{"const":"verified"}}}
SCHEMA["then"]={"required":["evidence"]}
def run(args, cwd, timeout=30):
    try:
        p=subprocess.run(args,cwd=cwd,capture_output=True,text=True,errors="replace",timeout=timeout)
        return p.returncode,p.stdout
    except (OSError,subprocess.TimeoutExpired):
        return None,""
def scan(root):
    if not shutil.which("rg"):
        return {"status":"unknown","reason":"ripgrep unavailable","candidates":[]}
    rc,out=run(["rg","--json","--ignore-case","--hidden","-g","*.md","-g","*.txt","-g","*.py","-g","*.js","-g","*.mjs","-g","!**/.git/**","-g","!**/node_modules/**","-g","!**/.venv/**","-g","!**/completion-events.jsonl",PATTERN,"packages"],root,90)
    hits=[]
    for line in out.splitlines():
        obj=json.loads(line)
        if obj.get("type")=="match":
            d=obj["data"]; path=d["path"].get("text")
            if path: hits.append({"path":path,"line":d["line_number"]})
    return {"status":"complete" if rc in (0,1) else "incomplete","exit":rc,"candidates":hits}
def validate(root):
    try:
        from jsonschema import Draft202012Validator
    except ImportError:
        return {"status":"unknown","errors":[{"reason":"jsonschema unavailable"}]}
    v=Draft202012Validator(SCHEMA); errors=[]; count=0
    for p in sorted(root.rglob("completion-events.jsonl")):
        if any(x in {".git","node_modules",".venv"} for x in p.parts): continue
        for n,line in enumerate(p.read_text(encoding="utf-8").splitlines(),1):
            if not line.strip(): continue
            count+=1
            try:
                if not v.is_valid(json.loads(line)): errors.append({"path":str(p.relative_to(root)),"line":n,"reason":"invalid event schema"})
            except ValueError: errors.append({"path":str(p.relative_to(root)),"line":n,"reason":"invalid JSON"})
    return {"status":"invalid" if errors else "valid","events":count,"errors":errors}
def dependency(root):
    if not shutil.which("uv"): return {"status":"unknown","reason":"uv unavailable"}
    rc,_=run(["uv","--offline","pip","check","--python",sys.executable],root)
    return {"status":"consistent" if rc==0 else "failed" if rc is not None else "unknown","exit":rc,"scope":"current Python environment only"}
def network(root, host):
    if not host: return {"status":"not_requested"}
    if not shutil.which("curl"): return {"status":"unknown","reason":"curl unavailable"}
    rc,out=run(["curl","-q","--head","--silent","--show-error","--output","/dev/null","--write-out","%{http_code}","--max-time","10","--proto","=https","https://"+host+"/"],root,15)
    return {"host":host,"exit":rc,"http":out.strip(),"status":{0:"http_response",5:"proxy_dns",6:"dns",7:"connection",28:"timeout",35:"tls",60:"tls"}.get(rc,"unknown")}
def main():
    p=argparse.ArgumentParser();p.add_argument("root",type=Path);p.add_argument("--out",type=Path,required=True);p.add_argument("--probe",choices=["github.com","pypi.org","registry.npmjs.org"]);mode=p.add_mutually_exclusive_group();mode.add_argument("--dispatch-snapshot",type=Path);mode.add_argument("--dispatch-live",action="store_true");a=p.parse_args()
    root=a.root.resolve();out=a.out.resolve()
    if not (root/"packages").is_dir(): p.error("META repository packages directory required")
    out.mkdir(parents=True,exist_ok=True)
    queue=out/"codex-tasks.json"
    if queue.exists(): queue.unlink()
    report={"discovery":scan(root),"schema":validate(root),"dependencies":dependency(root),"network":retry_probe(network,root,a.probe),"collector":"not_run"}
    report["dependency_graph"]=dependency_graph(root,report["dependencies"],out)
    if report["schema"]["status"]=="valid":
        rc,_=run([sys.executable,str(Path(__file__).with_name("collect.py")),str(root),"--out",str(queue)],root,90)
        report["collector"]="complete" if rc==0 else "failed"
        if rc!=0 and queue.exists(): queue.unlink()
    report["dispatch"]="not_requested"
    if a.dispatch_snapshot or a.dispatch_live:
        report["dispatch"]="blocked"
        if report["collector"]=="complete" and report["discovery"]["status"]=="complete":
            args=[sys.executable,str(Path(__file__).with_name("dispatch.py")),str(queue),"--out",str(out/"dispatch-plan.json")]
            args+=["--snapshot",str(a.dispatch_snapshot.resolve())] if a.dispatch_snapshot else ["--live"]
            rc,_=run(args,root,120)
            report["dispatch"]="planned" if rc==0 else "incomplete"
    (out/"diagnostics.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("candidates=%d schema=%s collector=%s"%(len(report["discovery"]["candidates"]),report["schema"]["status"],report["collector"]))
    return 0 if report["collector"]=="complete" and report["discovery"]["status"]=="complete" and report["dispatch"] in {"not_requested","planned"} else 2
if __name__=="__main__": raise SystemExit(main())
