#!/usr/bin/env python3
"""Prepare a checkpoint-guard overlay for an explicitly authorized META package.
Preserve existing content and manifests; no publishing or network calls."""
import argparse, json, zipfile
from pathlib import Path

MARKER = "## Mandatory META CHECKPOINT GUARD v1.2"
GUARD = "skills/meta-checkpoint-guard/SKILL.md"
HOOK = """## Mandatory META CHECKPOINT GUARD v1.2
Before project work, before risky or long operations, after every meaningful stage, and before ending a turn with changed artifacts, execute the sibling ../meta-checkpoint-guard/SKILL.md contract. Restore stable START_HERE.md and PROGRESS.json; save actual code, assets and development decisions in META ASSETS and the authorized GitHub working branch; verify both stores before declaring the stage saved. Preserve earlier checkpoints and mark pending sync if either store fails. Shared helpers apply this at the project boundary, not recursively. Existing quality gates remain mandatory.
"""

def prepare(source, template):
    source = source.resolve()
    def read(rel):
        p = source / rel
        if p.is_symlink() or not p.resolve().is_relative_to(source):
            raise ValueError("unsafe path: " + str(rel))
        return p.read_bytes()
    files = {}
    manifests = [p for p in ("plugin.json", ".codex-plugin/plugin.json") if (source/p).is_file()]
    if not manifests:
        raise ValueError("no plugin manifest")
    for p in manifests:
        files[p] = read(p)
        json.loads(files[p])
    entries = sorted(source.glob("skills/*/SKILL.md"))
    if not entries:
        raise ValueError("no skill entrypoints")
    contract = template.read_text(encoding="utf-8")
    if "# META CHECKPOINT GUARD v1.2" not in contract:
        raise ValueError("invalid guard template")
    if (source/GUARD).is_file():
        old = read(GUARD).decode("utf-8")
        if "# META CHECKPOINT GUARD v1.2" not in old:
            raise ValueError("existing guard differs; reconcile manually without losing constraints")
        contract = old
    files[GUARD] = contract.encode("utf-8")
    for p in entries:
        rel = p.relative_to(source).as_posix()
        if rel == GUARD:
            continue
        old = read(rel).decode("utf-8")
        if MARKER not in old or "../meta-checkpoint-guard/SKILL.md" not in old:
            files[rel] = (old.rstrip()+"\n\n"+HOOK).encode("utf-8")
    return files

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--authorized-meta-package", action="store_true", required=True)
    ns = ap.parse_args()
    template = Path(__file__).resolve().parent.parent / "checkpoint-adoption" / "guard-skill.md"
    files = prepare(ns.source, template)
    with zipfile.ZipFile(ns.output, "x", compression=zipfile.ZIP_DEFLATED) as z:
        for path, data in sorted(files.items()):
            z.writestr(path, data)
    print("Overlay prepared. Publish with expected_release_id; verify live readback and dual-save separately.")

if __name__ == "__main__":
    main()
