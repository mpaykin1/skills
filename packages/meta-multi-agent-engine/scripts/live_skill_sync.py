#!/usr/bin/env python3
"""Read-only fresh META skill resolution; requires Python 3 and git."""
import argparse
import json
import re
import subprocess
from pathlib import PurePosixPath

UPSTREAM = "https://github.com/mpaykin1/skills.git"
def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args], text=True).strip()

def resolve(repo, name):
    # Fetch into FETCH_HEAD only, no checkout, merge, or working tree edits.
    git(repo, "fetch", "--no-tags", UPSTREAM, "refs/heads/main")
    sha = git(repo, "rev-parse", "--verify", "FETCH_HEAD^{commit}")
    if not re.fullmatch(r"[0-9a-f]{40,64}", sha):
        raise ValueError("invalid commit SHA")
    catalog = json.loads(git(repo, "show", sha + ":catalog.json"))
    matches = [p for p in catalog["packages"] if p["name"] == name]
    if len(matches) != 1:
        raise ValueError("package absent or ambiguous; resolve verified aliases first")
    p = matches[0]
    root = "packages/" + name
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*", name):
        raise ValueError("unsafe package name")
    paths = sorted(set([p["skill"]] + p.get("skills", []) + p.get("additional_skills", [])))
    for path in paths:
        parts = PurePosixPath(path).parts
        if ".." in parts or not path.startswith(root + "/") or not path.endswith("/SKILL.md"):
            raise ValueError("unexpected skill path: " + path)
        if git(repo, "cat-file", "-t", sha + ":" + path) != "blob":
            raise ValueError("missing source: " + path)
    if git(repo, "cat-file", "-t", sha + ":" + root) != "tree":
        raise ValueError("missing package tree")
    return {"name": name, "version": p["version"], "commit": sha,
            "tree": git(repo, "rev-parse", sha + ":" + root),
            "root": root, "skills": paths,
            "url": "https://github.com/mpaykin1/skills/tree/" + sha + "/" + root,
            "status": p.get("status"), "excluded": p.get("excluded", [])}

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("repo")
    parser.add_argument("skill")
    args = parser.parse_args()
    print(json.dumps(resolve(args.repo, args.skill), ensure_ascii=False, indent=2))
