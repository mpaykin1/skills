#!/usr/bin/env python3
"""Build a non-destructive META ASSETS connection overlay for one exported plugin.
Run from a checkout of meta-assets-code-library-v1. Does not publish, execute
plugin code, change original sources, or access private Library automatically.
"""
import argparse, json, re, shutil, zipfile
from pathlib import Path
from checkpoint_overlay import prepare, HOOK, MARKER

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source",type=Path,help="trusted, extracted current plugin release")
    ap.add_argument("entry",help="verified root-relative primary SKILL.md path")
    ap.add_argument("output",type=Path,help="new overlay ZIP; never overwrite")
    ns=ap.parse_args()
    source=ns.source.resolve()
    root=Path(__file__).resolve().parent.parent
    entry=Path(ns.entry)
    if entry.is_absolute() or ".." in entry.parts or entry.name!="SKILL.md" or len(entry.parts)!=3 or entry.parts[0]!="skills":
        ap.error("entry must be skills/<verified-name>/SKILL.md")
    def read(rel):
        p=(source/rel)
        if not p.resolve().is_relative_to(source) or p.is_symlink():
            raise ValueError("unsafe source path: "+str(rel))
        return p.read_bytes()
    manifests={}
    for rel in ["plugin.json",".codex-plugin/plugin.json"]:
        if (source/rel).is_file():
            manifests[rel]=read(rel)
    if not manifests: ap.error("no plugin manifest found")
    name=json.loads(next(iter(manifests.values())))["name"]
    inventory=json.loads((root/"routes.json").read_text(encoding="utf-8"))["code_contract_inventory"]
    if name not in {p["name"] for p in inventory}: ap.error("not an inventoried authored plugin")
    marker="## META ASSETS connection — meta-code-assets-v1"
    original=read(entry).decode("utf-8")
    hook="""
## META ASSETS connection — meta-code-assets-v1
Before and after any production, repair, code, asset or demo cycle, read and apply ../meta-assets-library/SKILL.md. Resolve verified existing packages in /META ASSETS/ before creating duplicates. Preserve originals, rights, version and all quality guards. Follow compatible routes in routes.json; route entries are not evidence of execution. Store only actual artifacts. If tools or permissions are missing, append the precise blocker to CODEX-TODO.md. No main or meta6 changes.
"""
    if entry.parent.name=="meta-assets-library": ap.error("entry must not be the shared module")
    contract=(root/"SKILL.md").read_text(encoding="utf-8")
    # Preserve existing module text rather than discarding additional local constraints.
    mod=Path("skills/meta-assets-library/SKILL.md")
    if (source/mod).is_file():
        old=read(mod).decode("utf-8")
        if "meta-code-assets-v1" not in old:
            contract=old+"\n\n"+contract[contract.index("## META CODE + ASSETS v1"):]
        else:
            contract=old
    files={**manifests,str(entry):original.encode() if marker in original else (original.rstrip()+"\n\n"+hook.strip()+"\n").encode(),str(mod):contract.encode()}
    for script in ["meta_pack.py","verify_pack.py"]:
        p=root/"scripts"/script
        rel="skills/meta-assets-library/scripts/"+script
        if p.is_file() and not (source/rel).exists(): files[rel]=p.read_bytes()
    todo=entry.parent/"CODEX-TODO.md"
    note="""## META ASSETS — stage 3
- Publish overlay only with the observed current release ID; preserve all omitted files and manifest identity.
- Re-read the published entrypoint and library contract. Record real release, not a route-only claim.
- Stage 4: select rights-cleared code/assets, save immutable candidate packs to /META ASSETS/ with verified bytes and dependencies.
- Stage 5: verify a real compatible downstream consumer before marking reuse complete.
- No main or meta6 changes. No public export of private source or binaries.
"""
    previous=read(todo).decode("utf-8") if (source/todo).is_file() else ""
    files[str(todo)]=(previous if "## META ASSETS — stage 3" in previous else previous.rstrip()+"\n\n"+note).lstrip("\n").encode()
    # Enforce the guard on every skill entrypoint in the current authorized export.
    checkpoint_files=prepare(source,root/"checkpoint-adoption"/"guard-skill.md")
    for path,data in checkpoint_files.items():
        if path in files and path.startswith("skills/") and path.endswith("/SKILL.md"):
            current=files[path].decode("utf-8")
            if MARKER not in current or "../meta-checkpoint-guard/SKILL.md" not in current:
                files[path]=(current.rstrip()+"\n\n"+HOOK).encode("utf-8")
        elif path not in files:
            files[path]=data
    if ns.output.exists(): ap.error("output already exists")
    with zipfile.ZipFile(ns.output,"x",compression=zipfile.ZIP_DEFLATED) as z:
        for p,data in sorted(files.items()): z.writestr(p,data)
    print(f"Prepared {name}: {ns.output}; publication and runtime reuse NOT confirmed")

if __name__=="__main__": main()
