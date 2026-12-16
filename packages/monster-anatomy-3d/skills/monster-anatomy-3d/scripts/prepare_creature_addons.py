#!/usr/bin/env python3
"""Prepare three pinned upstream GPL Blender extensions outside the game runtime."""
import argparse
import pathlib
import re
import shutil
import subprocess
import tempfile
import tomllib
import zipfile

TOOLS = {
    "dynamic_skinning": ("drohmer/dynamic_skinning", "8a473978078cc3984f417d72863fe02d9bbac375", "blender_addon/dynamic_skinning", "0.1.2", (4,4,0)),
    "flexforge": ("PieroFra/FlexForge", "6e7fbd4f7bf1425f8fb812da1b238c72d9d923db", "flexforge", "1.6.2", (4,2,0)),
    "open_skin": ("Geguchh024/open-skin", "da9ca8f51ac77b7dda5686ec66823f800cafdde0", "open_skin", "0.2.0", (4,5,0)),
}

def run(*cmd, cwd=None):
    return subprocess.check_output(list(map(str, cmd)), cwd=cwd, stderr=subprocess.STDOUT, text=True).strip()

def validate_manifest(m, name, version):
    if m.get("id") != name or m.get("version") != version:
        raise RuntimeError(f"Unexpected manifest for {name}")
    if m.get("type") != "add-on" or "SPDX:GPL-3.0-or-later" not in m.get("license", []):
        raise RuntimeError(f"Unexpected extension type or license for {name}")

def prepare(name, out, blender, bversion):
    repo, commit, rel, version, minimum = TOOLS[name]
    if bversion < minimum:
        raise RuntimeError(f"{name} requires Blender >= {minimum}")
    final = out / f"{name}-{version}.zip"
    if final.exists():
        raise FileExistsError(final)
    with tempfile.TemporaryDirectory(prefix="creature-addon-") as temp:
        tmp = pathlib.Path(temp)
        src = tmp / "source"
        src.mkdir()
        run("git", "init", "--quiet", cwd=src)
        run("git", "fetch", "--depth=1", "https://github.com/" + repo + ".git", commit, cwd=src)
        run("git", "checkout", "--detach", "FETCH_HEAD", cwd=src)
        if run("git", "rev-parse", "HEAD", cwd=src) != commit:
            raise RuntimeError("Upstream commit mismatch")
        ext = src / rel
        with (ext / "blender_manifest.toml").open("rb") as fp:
            validate_manifest(tomllib.load(fp), name, version)
        dist = tmp / "dist"
        dist.mkdir()
        run(blender, "--command", "extension", "build", "--source-dir", ext, "--output-dir", dist)
        zips = list(dist.glob("*.zip"))
        if len(zips) != 1:
            raise RuntimeError("Expected one Blender-built extension archive")
        with zipfile.ZipFile(zips[0]) as z:
            if z.testzip() is not None:
                raise RuntimeError("Corrupt archive")
            validate_manifest(tomllib.loads(z.read("blender_manifest.toml").decode("utf-8")), name, version)
        # Distribution is separate from runtime. Preserve entire checked-out
        # source including notices; never embed GPL code in HTML or GLB.
        provenance = out / (name + "-source")
        if provenance.exists():
            raise FileExistsError(provenance)
        shutil.copytree(src, provenance, ignore=shutil.ignore_patterns(".git"))
        shutil.copy2(zips[0], final)
        print(f"{name}: prepared {final} from {commit}")

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--blender", default="blender")
    p.add_argument("--out", type=pathlib.Path, required=True)
    p.add_argument("--tool", choices=["all", *TOOLS], default="all")
    a = p.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    blender = shutil.which(a.blender)
    if not blender:
        raise SystemExit("Blender executable unavailable")
    if not shutil.which("git"):
        raise SystemExit("Git executable unavailable")
    match = re.search(r"Blender (\d+)\.(\d+)\.(\d+)", run(blender, "--version"))
    if not match:
        raise SystemExit("Cannot determine Blender version")
    version = tuple(map(int, match.groups()))
    failures = []
    for name in TOOLS if a.tool == "all" else [a.tool]:
        try:
            prepare(name, a.out.resolve(), blender, version)
        except Exception as e:
            failures.append(name)
            print(f"{name}: FAILED: {e}")
    if failures:
        raise SystemExit("Not prepared: " + ", ".join(failures))

if __name__ == "__main__":
    main()
