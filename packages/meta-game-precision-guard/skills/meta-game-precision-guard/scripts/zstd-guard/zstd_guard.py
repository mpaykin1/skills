"""Offline Zstandard candidate builder. Never changes source assets or game."""
import argparse
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import tempfile

VERSION="1.5.7"
MAX_BYTES=64*1024*1024
LEVELS=(3,9,19)
def digest(data):
    return hashlib.sha256(data).hexdigest()
def b64size(n):
    return 4*((n+2)//3)
def load(path):
    if path.stat().st_size>2_000_000:
        raise ValueError("JSON input exceeds 2 MB")
    return json.loads(path.read_text(encoding="utf-8"))
def inside(root,name):
    path=(root/name).resolve(strict=True)
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError("Asset must be an ordinary file inside source root")
    return path
def run(exe,args,data=None,timeout=45):
    return subprocess.run([exe,*args],input=data,stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,check=True,timeout=timeout).stdout
def build(root,plan,manifest,decoder,out=None):
    exe=shutil.which("zstd")
    if not exe or not re.search(r"\bv"+re.escape(VERSION)+r"\b",run(exe,["--version"]).decode()):
        raise ValueError("Require actual Zstandard CLI "+VERSION)
    if plan.get("status")!="CONTRACT_VALID_RUNTIME_UNVERIFIED":
        raise ValueError("Require actual Ajv makePlan output")
    for k in ("game","revision","contractHash"):
        if not plan.get(k) or plan[k]!=manifest.get(k):
            raise ValueError("Plan/manifest mismatch: "+k)
    if manifest.get("version")!="1" or manifest.get("transport")!="base64":
        raise ValueError("Only explicit existing base64 asset transport supported")
    cases={(c["contractId"],c["scenarioId"]):c for c in plan["cases"]}
    decoder=decoder.resolve(strict=True)
    if not decoder.is_file() or decoder.stat().st_size>4*1024*1024:
        raise ValueError("Require actual complete bundled decoder + loader")
    dec=decoder.read_bytes()
    if not dec or digest(dec)!=manifest["decoderSha256"] or manifest.get("decoderApproved") is not True:
        raise ValueError("Decoder bytes or approval missing")
    if not manifest.get("decoderLicenseSource"):
        raise ValueError("Decoder license source missing")
    overhead=manifest["extraOverheadBytes"]
    if type(overhead) is not int or overhead<0:
        raise ValueError("Explicit nonnegative additional overhead required")
    assets=manifest["assets"]
    if not isinstance(assets,list) or not 1<=len(assets)<=256:
        raise ValueError("Require 1..256 assets")
    root=root.resolve(strict=True)
    total=0
    seen=set()
    seen_paths=set()
    rows=[]
    chosen={}
    for a in assets:
        aid=a["id"]
        if not isinstance(aid,str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,100}",aid) or aid in seen:
            raise ValueError("Invalid/duplicate asset ID")
        seen.add(aid)
        case=cases.get((a["contractId"],a["scenarioId"]))
        if not case or case["category"]!="optimization":
            raise ValueError("Missing optimization contract for "+aid)
        if a.get("approved") is not True or not a.get("source"):
            raise ValueError("Asset source/approval missing")
        path=inside(root,a["path"])
        if path in seen_paths:
            raise ValueError("Duplicate physical asset input")
        seen_paths.add(path)
        total+=path.stat().st_size
        if total>MAX_BYTES:
            raise ValueError("Asset batch exceeds 64 MiB")
        raw=path.read_bytes()
        if digest(raw)!=a["sha256"]:
            raise ValueError("Source hash mismatch: "+aid)
        candidates=[]
        if raw:
            for level in LEVELS:
                packed=run(exe,["-q","-c","-T1","--check","-"+str(level)],raw)
                restored=run(exe,["-q","-d","-c"],packed)
                if restored!=raw or digest(restored)!=a["sha256"]:
                    raise ValueError("Byte parity failed: "+aid)
                candidates.append((level,packed))
        best=min(candidates,key=lambda v:(len(v[1]),v[0])) if candidates else None
        use=bool(best and b64size(len(best[1]))<b64size(len(raw)))
        if use:
            chosen[aid]=best[1]
        rows.append({"id":aid,"contractId":a["contractId"],"scenarioId":a["scenarioId"],
            "sha256":a["sha256"],"sourceBytes":len(raw),
            "candidateBytes":len(best[1]) if use else len(raw),
            "level":best[0] if use else None,"transport":"zstd" if use else "original",
            "candidateSha256":digest(best[1]) if use else a["sha256"]})
    before=sum(b64size(r["sourceBytes"]) for r in rows)
    payload=sum(b64size(r["candidateBytes"]) for r in rows)
    # Count entire approved decoder bundle conservatively as base64.
    decoder_cost=b64size(len(dec))
    after=payload+decoder_cost+overhead
    accepted=bool(chosen and after<before)
    if out is not None and accepted:
        out=out.resolve()
        if out.exists() or out.is_relative_to(root):
            raise ValueError("Output must be new and outside source root")
        out.parent.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
            stage=pathlib.Path(tmp)/"candidate"
            stage.mkdir()
            for aid,packed in chosen.items():
                (stage/(aid+".zst")).write_bytes(packed)
            stage.rename(out)
    return {"status":"ZSTD_CANDIDATE_RUNTIME_UNVERIFIED" if accepted else "NO_ESTIMATED_NET_WIN_RUNTIME_UNVERIFIED",
        "version":VERSION,"game":plan["game"],"revision":plan["revision"],"contractHash":plan["contractHash"],
        "baselineBase64Bytes":before,"candidatePayloadBase64Bytes":payload,
        "decoderBase64Bytes":decoder_cost,"extraOverheadBytes":overhead,"estimatedCandidateBytes":after,
        "decoderSha256":digest(dec),"assets":rows,"written":bool(out is not None and accepted)}
def main():
    p=argparse.ArgumentParser()
    for name in ("root","plan","manifest","decoder"):
        p.add_argument(name,type=pathlib.Path)
    p.add_argument("--out",type=pathlib.Path)
    a=p.parse_args()
    print(json.dumps(build(a.root,load(a.plan),load(a.manifest),a.decoder,a.out),indent=2))
if __name__=="__main__":
    main()
