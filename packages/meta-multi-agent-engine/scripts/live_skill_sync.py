#!/usr/bin/env python3
"""Read-only fresh META skill resolution; requires Python 3 and git."""
import argparse
import json
import re
import subprocess
import uuid
from pathlib import PurePosixPath

UPSTREAM = "https://github.com/mpaykin1/skills.git"
def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args], text=True).strip()


def resolve(repo, name):
    # FETCH_HEAD is shared by all processes in a checkout. Pin this run under
    # its own ref without updating FETCH_HEAD, remote tracking refs or the index.
    ref = "refs/meta-live-skill-sync/" + uuid.uuid4().hex
    sha = None
    try:
        git(repo, "fetch", "--no-tags", "--no-write-fetch-head",
            "--no-recurse-submodules", UPSTREAM, "refs/heads/main:" + ref)
        sha = git(repo, "rev-parse", "--verify", ref + "^{commit}")
        return resolve_at(repo, name, sha)
    finally:
        if sha is not None:
            git(repo, "update-ref", "-d", ref, sha)

def resolve_at(repo, name, sha):
    if not re.fullmatch(r"[0-9a-f]{40,64}", sha):
        raise ValueError("invalid commit SHA")
    catalog = json.loads(git(repo, "show", sha + ":catalog.json"))
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*", name):
        raise ValueError("unsafe skill name")
    if not isinstance(catalog.get("index"), list):
        raise ValueError("shared index missing; regenerate using repository tools")
    matches = [row for row in catalog["index"] if row["name"] == name]
    if len(matches) != 1:
        raise ValueError("skill absent or ambiguous in canonical index")
    entry = matches[0]
    primary = entry["path"]
    parts = PurePosixPath(primary).parts
    if (len(parts) < 5 or parts[0] != "packages" or ".." in parts
            or parts[2] != "skills" or parts[-1] != "SKILL.md"
            or parts[-2] != name):
        raise ValueError("unexpected indexed skill path")
    package = parts[1]
    if entry.get("package", package) != package:
        raise ValueError("index package mismatch")
    root = "packages/" + package
    packages = [p for p in catalog["packages"] if p["name"] == package]
    if len(packages) != 1:
        raise ValueError("indexed package absent or ambiguous")
    p = packages[0]
    paths = sorted(set([primary, p["skill"]] + p.get("skills", []) + p.get("additional_skills", [])))
    for path in paths:
        parts = PurePosixPath(path).parts
        if ".." in parts or not path.startswith(root + "/") or not path.endswith("/SKILL.md"):
            raise ValueError("unexpected skill path: " + path)
        if git(repo, "cat-file", "-t", sha + ":" + path) != "blob":
            raise ValueError("missing source: " + path)
    if git(repo, "cat-file", "-t", sha + ":" + root) != "tree":
        raise ValueError("missing package tree")
    return {"name": name, "package": package, "description": entry["description"],
            "path": primary, "version": p["version"], "commit": sha,
            "tree": git(repo, "rev-parse", sha + ":" + root),
            "root": root, "skills": paths, "copies": entry.get("copies", []),
            "url": "https://github.com/mpaykin1/skills/tree/" + sha + "/" + root,
            "status": p.get("status"), "excluded": p.get("excluded", [])}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("repo")
    parser.add_argument("skill")
    args = parser.parse_args()
    print(json.dumps(resolve(args.repo, args.skill), ensure_ascii=False, indent=2))
