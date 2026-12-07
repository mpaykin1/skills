#!/usr/bin/env python3
"""META FINISH FAST: native Beads adapter, no shadow task database."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

VERSION = "1.3.4"
PACKAGE = Path(__file__).resolve().parents[1]

def fail(message):
    raise SystemExit(message)

def nonempty(value):
    if not value.strip():
        raise argparse.ArgumentTypeError("empty value")
    return value

def issue_id(value):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", value):
        raise argparse.ArgumentTypeError("invalid Beads ID")
    return value

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("--project", required=True, type=Path)
p.add_argument("--bd", type=Path, help="path to a verified bd executable")
s = p.add_subparsers(dest="action", required=True)
s.add_parser("init", help="initialize only a new project-local store")
c = s.add_parser("create")
c.add_argument("id", type=issue_id)
c.add_argument("--title", required=True, type=nonempty)
c.add_argument("--result", required=True, type=nonempty)
c.add_argument("--acceptance", required=True, type=nonempty)
c.add_argument("--minutes", required=True, type=int)
c.add_argument("--budget", default=5, type=int)
c.add_argument("--priority", type=int, choices=range(5), default=1)
c.add_argument("--depends", nargs="*", type=issue_id, default=[])
r = s.add_parser("ready")
r.add_argument("ids", nargs="+", type=issue_id, help="approved release atom IDs only")
r.add_argument("--budget", default=5, type=int)
q = s.add_parser("claim")
q.add_argument("id", type=issue_id)
q.add_argument("--budget", default=5, type=int)
f = s.add_parser("finish")
f.add_argument("id", type=issue_id)
f.add_argument("--artifact", required=True, type=Path)
f.add_argument("--accepted", required=True, type=nonempty,
               help="observed acceptance result, not an intention")
b = s.add_parser("block")
b.add_argument("id", type=issue_id)
b.add_argument("--reason", required=True, type=nonempty)
a = p.parse_args()

project = a.project.resolve()
if not project.is_dir():
    fail("Project directory does not exist")
local = PACKAGE / "node_modules" / ".bin" / ("bd.cmd" if os.name == "nt" else "bd")
binary = str(a.bd.resolve()) if a.bd else (str(local) if local.exists() else shutil.which("bd"))
if not binary:
    fail("BEADS_UNAVAILABLE: install the pinned package outside the work-pass budget")
env = dict(os.environ)
env["BEADS_DIR"] = str(project / ".beads")
# Do not inherit routing to a different project or remote service.
for key in ("BEADS_DB", "BD_DB", "BD_SERVER_URL", "BEADS_SERVER_URL"):
    env.pop(key, None)

def run(*args, as_json=True):
    cmd = [binary, *args] + (["--json"] if as_json else [])
    try:
        result = subprocess.run(cmd, cwd=project, env=env, capture_output=True,
                                text=True, timeout=25, check=True)
    except (subprocess.SubprocessError, OSError) as exc:
        detail = getattr(exc, "stderr", None) or str(exc)
        fail("BEADS_ERROR: " + detail[:1500])
    if not as_json:
        return result.stdout
    try:
        return json.loads(result.stdout)
    except ValueError:
        fail("BEADS_ERROR: expected JSON; no operation is assumed successful")

version = run("--version", as_json=False)
if not re.search(r"(?<![\d.])" + re.escape(VERSION) + r"(?![\d.\w-])", version):
    fail("BEADS_VERSION_MISMATCH: expected " + VERSION)
if a.action == "init":
    if (project / ".beads").exists():
        fail("Existing store: inspect it, never reinitialize automatically")
    print(run("init", "--quiet", "--stealth", as_json=False))
    sys.exit(0)
if not (project / ".beads").is_dir():
    fail("No project-local Beads store; initialize once or use existing tracker")

def rows(value):
    if not isinstance(value, list) or not all(isinstance(x, dict) and isinstance(x.get("id"), str) for x in value):
        fail("BEADS_ERROR: unexpected issue-list schema")
    return value

def eligible(ids, budget):
    if budget <= 0:
        fail("Budget must be positive")
    candidates = []
    for row in rows(run("ready")):
        estimate = row.get("estimated_minutes")
        if (row["id"] in ids and row.get("status") == "open"
            and isinstance(estimate, int) and not isinstance(estimate, bool)
            and 0 < estimate <= budget
            and str(row.get("acceptance_criteria") or "").strip()
            and row.get("priority") in (0, 1, 2, 3)):
            candidates.append(row)
    return sorted(candidates, key=lambda x: (x["priority"], x["estimated_minutes"], x["id"]))

def output(data):
    print(json.dumps(data, ensure_ascii=False))

if a.action == "create":
    if not 0 < a.minutes <= a.budget or a.id in a.depends or len(set(a.depends)) != len(a.depends):
        fail("REVISE: split oversized atom or fix dependencies")
    args = ["create", "--id", a.id, "--title", a.title, "--type", "task",
            "--description", a.result, "--acceptance", a.acceptance,
            "--estimate", str(a.minutes), "--priority", str(a.priority)]
    if a.depends:
        args += ["--deps", ",".join(a.depends)]
    output(run(*args))
elif a.action == "ready":
    candidates = eligible(set(a.ids), a.budget)
    output({"status": "READY" if candidates else "NO_ELIGIBLE_ATOM",
            "next": candidates[0] if candidates else None,
            "eligible": [x["id"] for x in candidates]})
elif a.action == "claim":
    if not eligible({a.id}, a.budget):
        fail("REVISE: atom no longer eligible; refresh the queue")
    output(run("update", a.id, "--claim"))
elif a.action == "finish":
    artifact = (project / a.artifact).resolve()
    if not artifact.is_relative_to(project) or not artifact.is_file() or artifact.stat().st_size == 0:
        fail("Cannot close: a nonempty saved project artifact is required")
    output(run("close", a.id, "--reason", "Accepted: " + a.accepted + "; artifact: " + str(artifact.relative_to(project))))
elif a.action == "block":
    # Keep the issue open for a later explicit unblock, not falsely completed.
    output(run("update", a.id, "--status", "blocked", "--notes", a.reason))
