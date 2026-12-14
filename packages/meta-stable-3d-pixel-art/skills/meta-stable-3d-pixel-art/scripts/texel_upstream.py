#!/usr/bin/env python3
"""Acquire and build the actual upstream MIT WebGPU renderer, never a substitute."""
import argparse
import pathlib
import re
import shutil
import subprocess
import sys

REPO = "https://github.com/dylanebert/texel-splatting.git"
PIN = "80cc0ca32944d2924dfccfa0286eebe16bbb73bc"

def run(args, cwd=None, capture=False):
    result = subprocess.run(args, cwd=cwd, check=True, text=True,
                            stdout=subprocess.PIPE if capture else None)
    return result.stdout.strip() if capture else None

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mode", choices=["fetch", "build", "preview"])
    ap.add_argument("--workspace", required=True, type=pathlib.Path)
    a = ap.parse_args()
    root = a.workspace.resolve()
    root.mkdir(parents=True, exist_ok=True)
    repo = root / "texel-splatting"
    if not shutil.which("git"):
        raise RuntimeError("Git is required")
    if not repo.exists():
        repo.mkdir()
        run(["git", "init", "--quiet"], repo)
        run(["git", "remote", "add", "origin", REPO], repo)
    if not (repo / ".git").is_dir():
        raise RuntimeError("Refusing to overwrite non-Git directory")
    if run(["git", "remote", "get-url", "origin"], repo, True) != REPO:
        raise RuntimeError("Unexpected upstream")
    if run(["git", "status", "--porcelain", "--untracked-files=normal"], repo, True):
        raise RuntimeError("Preserve local edits; use another workspace")
    try:
        run(["git", "cat-file", "-e", PIN + "^{commit}"], repo)
    except subprocess.CalledProcessError:
        run(["git", "fetch", "--no-tags", "--depth=1", "origin", PIN], repo)
    run(["git", "checkout", "--detach", PIN], repo)
    if run(["git", "rev-parse", "HEAD"], repo, True) != PIN:
        raise RuntimeError("Pin mismatch")
    license_text = (repo / "LICENSE").read_text(encoding="utf-8")
    if "MIT License" not in license_text or "Dylan Ebert" not in license_text:
        raise RuntimeError("Unexpected upstream license")
    if not (repo / "src").is_dir() or not (repo / "bun.lock").is_file():
        raise RuntimeError("Incomplete upstream checkout")
    print("Verified upstream source:", PIN, flush=True)
    if a.mode == "fetch":
        return
    if not shutil.which("bun"):
        raise RuntimeError("Bun >= 1.4.3 required")
    version = run(["bun", "--version"], repo, True)
    match = re.match(r"^(\d+)\.(\d+)\.(\d+)", version)
    if not match or tuple(map(int, match.groups())) < (1, 4, 3):
        raise RuntimeError("Bun >= 1.4.3 required, found " + version)
    run(["bun", "install", "--frozen-lockfile", "--ignore-scripts"], repo)
    run(["bun", "run", "check"], repo)
    run(["bun", "run", "build"], repo)
    if not (repo / "dist" / "index.html").is_file():
        raise RuntimeError("Expected Vite build output missing")
    # Preserve attribution in the distributable, not just in source.
    shutil.copyfile(repo / "LICENSE", repo / "dist" / "LICENSE-texel-splatting.txt")
    print("Build exists:", repo / "dist" / "index.html", flush=True)
    print("Visual/WebGPU acceptance is separate; no rendering PASS claimed.", flush=True)
    if a.mode == "preview":
        run(["bun", "run", "preview", "--host", "127.0.0.1"], repo)

if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError, subprocess.CalledProcessError) as e:
        print("BLOCKED:", e, file=sys.stderr)
        sys.exit(1)
