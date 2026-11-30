"""Optional dependency graph and bounded retry; never install or publish."""
import json
import shutil
import subprocess
import sys
import time

def execute(args, cwd, timeout=30):
    try:
        p = subprocess.run(args, cwd=cwd, capture_output=True, text=True, errors="replace", timeout=timeout)
        return p.returncode, p.stdout
    except (OSError, subprocess.TimeoutExpired):
        return None, ""

def dependency_graph(root, check, out):
    result = {"scope":"current Python interpreter only","check_status":check["status"]}
    # Use pipdeptree when installed in the same interpreter; graph data stays local.
    rc, raw = execute([sys.executable,"-m","pipdeptree","--warn","fail","--json"], root, 45)
    if rc in (0,1) and raw:
        try:
            nodes = json.loads(raw)
            if not isinstance(nodes,list): raise ValueError("not a graph")
            edges = sum(len(n["dependencies"]) for n in nodes)
            (out/"dependency-tree.local.txt").write_text(raw,encoding="utf-8")
            return {**result,"local_graph":"dependency-tree.local.txt","engine":"pipdeptree","exit":rc,"nodes":len(nodes),"edges":edges,"status":"captured"}
        except (ValueError,KeyError,TypeError):
            pass
    if not shutil.which("uv"):
        return {**result,"engine":None,"status":"unknown"}
    rc, raw = execute(["uv","--offline","pip","tree","--python",sys.executable,"--strict","--depth","2","--show-version-specifiers"],root,45)
    if raw.strip() and rc in (0,1):
        (out/"dependency-tree.local.txt").write_text(raw,encoding="utf-8")
    return {**result,"local_graph":"dependency-tree.local.txt" if raw.strip() and rc in (0,1) else None,"engine":"uv","exit":rc,"status":"captured" if raw.strip() and rc in (0,1) else "unknown","tree_lines":len(raw.splitlines())}

def retry_probe(probe, root, host):
    if not host:
        return probe(root, host)
    history=[]
    def attempt():
        item=probe(root,host)
        history.append({"exit":item.get("exit"),"http":item.get("http"),"status":item.get("status")})
        return item
    def transient(item):
        # Never retry DNS, TLS, permissions, 429 or unknown. Only safe HEAD reads.
        return item.get("status") in {"timeout","connection"} or (item.get("exit")==0 and item.get("http") in {"502","503","504"})
    try:
        from tenacity import Retrying, retry_if_result, stop_after_attempt, wait_exponential
    except ImportError:
        engine="stdlib"
        for i in range(3):
            result=attempt()
            if not transient(result) or i==2: break
            time.sleep(2**i)
    else:
        engine="tenacity"
        result=Retrying(retry=retry_if_result(transient),stop=stop_after_attempt(3),wait=wait_exponential(multiplier=1,min=1,max=2),retry_error_callback=lambda state:state.outcome.result())(attempt)
    return {**result,"retry_engine":engine,"attempts":len(history),"history":history}
