#!/usr/bin/env python3
"""Package the exact staged plugin overlay without touching original assets."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent / "overlay"
EXPECTED = {
    "skills/infinite-vertical-worlds/SKILL.md": "a74588a49335e448c149975c0bcbab76c58af818",
    "skills/vertical-architecture-bridge/SKILL.md": "2b5b84e68b6e64182d5424395341b54826314bf2",
    "plugin.json": "21f732e8a6fb28bb78e34fee344197d5cafb55a7",
    ".codex-plugin/plugin.json": "61b9f545172fe3166c96e539b5f57aaf70782e47",
}
VERSION = "0.7.4"

def git_blob(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode("ascii") + data).hexdigest()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    present = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*") if p.is_file()}
    if present != set(EXPECTED):
        raise SystemExit(f"Unexpected overlay paths: {present ^ set(EXPECTED)}")
    files = {}
    for name, expected in EXPECTED.items():
        data = (ROOT / name).read_bytes()
        if git_blob(data) != expected:
            raise SystemExit(f"Blob mismatch: {name}")
        if name.endswith("plugin.json"):
            if json.loads(data)["version"] != VERSION:
                raise SystemExit(f"Version mismatch: {name}")
        files[name] = data
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.output, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in sorted(files.items()):
            entry = ZipInfo(name, (2026, 12, 3, 0, 0, 0))
            entry.compress_type = ZIP_DEFLATED
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compresslevel=9)
    with ZipFile(args.output) as archive:
        if set(archive.namelist()) != set(EXPECTED) or archive.testzip():
            raise SystemExit("ZIP validation failed")
        for name, data in files.items():
            if archive.read(name) != data:
                raise SystemExit(f"ZIP byte mismatch: {name}")
    print(f"{hashlib.sha256(args.output.read_bytes()).hexdigest()}  {args.output}")

if __name__ == "__main__":
    main()
