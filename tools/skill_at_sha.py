#!/usr/bin/env python3
"""Read-only fresh META skill resolution; requires Python 3 and git.

os-01: перенесено как есть из PR #217 (packages/meta-multi-agent-engine/scripts/live_skill_sync.py,
ветка lab/meta-multi-agent-engine-v010, коммит 87bea41). Запуск: python3 tools/skill_at_sha.py . <имя-скила>
— печатает SHA main, путь SKILL.md, версию и ссылку на дерево пакета по этому SHA.
Claude и ChatGPT пишут этот SHA в отчёт: оба читали один и тот же исходник.
"""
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
    if (len(parts) == 5 and parts[0] == "packages"
            and parts[2] == "skills" and parts[-2:] == (name, "SKILL.md")):
        package = parts[1]
        root = "/".join(parts[:2])
        packages = [p for p in catalog["packages"] if p["name"] == package]
        if len(packages) != 1:
            raise ValueError("indexed package absent or ambiguous")
        p = packages[0]
        paths = sorted(set([primary, p["skill"]] + p.get("skills", []) + p.get("additional_skills", [])))
    elif (len(parts) == 6 and parts[:2] == ("meta-assets", "projects")
            and parts[3] == "skills" and parts[-2:] == (name, "SKILL.md")):
        # catalog_index.owner_of currently labels all project entries "projects".
        package = parts[2]
        root = "/".join(parts[:3])
        p = {}
        paths = [primary]
    else:
        raise ValueError("unexpected indexed skill path")
    if ".." in parts or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*", package):
        raise ValueError("unsafe source path")
    for path in paths:
        parts = PurePosixPath(path).parts
        if ".." in parts or not path.startswith(root + "/") or not path.endswith("/SKILL.md"):
            raise ValueError("unexpected skill path: " + path)
        if git(repo, "cat-file", "-t", sha + ":" + path) != "blob":
            raise ValueError("missing source: " + path)
    if git(repo, "cat-file", "-t", sha + ":" + root) != "tree":
        raise ValueError("missing package tree")
    return {"name": name, "package": package, "description": entry["description"],
            "path": primary, "version": p.get("version"), "commit": sha,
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
