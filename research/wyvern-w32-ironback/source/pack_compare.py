"""Optional offline build-time gzip selection. No runtime dependency on Blood."""
from pathlib import Path
import argparse, gzip, hashlib, io, json, os, subprocess, tempfile, time

def exact_gzip(blob: bytes, raw: bytes) -> bool:
    # Limit output to exact source bytes+1, never trust a header size.
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(blob)) as f:
            check=f.read(len(raw)+1)
            return check == raw and not f.read(1)
    except (OSError, EOFError, ValueError):
        return False
def select(raw: bytes, command: str | None, level: int=9):
    t=time.perf_counter();baseline=gzip.compress(raw,compresslevel=level,mtime=0);py_ms=(time.perf_counter()-t)*1000
    report={"raw_sha256":hashlib.sha256(raw).hexdigest(),"raw_bytes":len(raw),"python_bytes":len(baseline),"python_ms":py_ms,"selected":"python","candidate_valid":False}
    chosen=baseline
    if command:
        with tempfile.TemporaryDirectory(prefix="meta-blood-pack-") as d:
            inp=Path(d)/"input";out=Path(d)/"output.gz";inp.write_bytes(raw)
            t=time.perf_counter()
            try:
                cp=subprocess.run([str(Path(command).resolve()),str(inp),str(out),str(level),"1"],capture_output=True,timeout=120,check=True)
                if out.stat().st_size > len(raw)+len(baseline)+65536: raise ValueError("oversized candidate")
                candidate=out.read_bytes()
                report.update(blood_wall_ms=(time.perf_counter()-t)*1000,blood_bytes=len(candidate),candidate_valid=exact_gzip(candidate,raw))
                if report["candidate_valid"] and len(candidate)<len(baseline):
                    chosen=candidate;report["selected"]="blood"
            except (subprocess.SubprocessError,OSError,ValueError) as e:
                report["candidate_error"]=type(e).__name__
    assert exact_gzip(chosen,raw)
    report.update(selected_bytes=len(chosen),selected_sha256=hashlib.sha256(chosen).hexdigest())
    return chosen,report
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("input",type=Path);p.add_argument("output",type=Path);p.add_argument("--blood");p.add_argument("--level",type=int,choices=range(1,10),default=9);a=p.parse_args()
    if a.input.resolve()==a.output.resolve():raise SystemExit("do not overwrite source")
    raw=a.input.read_bytes();data,report=select(raw,a.blood,a.level)
    # Write the new candidate atomically within the explicit destination.
    a.output.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=a.output.parent,delete=False) as tmp:
        tmp.write(data);name=tmp.name
    os.replace(name,a.output)
    print(json.dumps(report,indent=2))
