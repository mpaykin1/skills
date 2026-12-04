#!/usr/bin/env python3
"""Read a locally available private META ASSETS CAS v6 mirror, without executing objects."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile
import zipfile

INDEX = "META-ASSETS-CAS-index-v6.json"
BASE = "meta-assets-artifacts-extracted.zip"
HASH = re.compile(r"^[0-9a-f]{64}$")

def local(root, name):
    if not isinstance(name, str) or Path(name).name != name or name in ("", ".", ".."):
        raise ValueError("Invalid mirror filename")
    p = (root / name).resolve()
    if p.parent != root:
        raise ValueError("Mirror path escapes root")
    return p

def copy_verified(source, destination, size, digest):
    h = hashlib.sha256()
    count = 0
    while True:
        chunk = source.read(1024 * 1024)
        if not chunk:
            break
        count += len(chunk)
        if count > size:
            raise ValueError("Object exceeds recorded size")
        h.update(chunk)
        destination.write(chunk)
    if count != size or h.hexdigest() != digest:
        raise ValueError("Object SHA-256 or size mismatch")

def assemble(root, name, dest):
    manifest_name = "meta-assets-artifacts-extracted.split.json" if name == BASE else name + ".split.json"
    doc = json.loads(local(root, manifest_name).read_text(encoding="utf-8"))
    if doc.get("schema") != "meta-split-archive-v1" or doc.get("archive") != name:
        raise ValueError("Split manifest mismatch")
    with tempfile.TemporaryFile() as combined:
        for i, part in enumerate(doc["parts"], 1):
            if part["name"] != name + ".part" + str(i).zfill(3):
                raise ValueError("Invalid part order")
            with local(root, part["name"]).open("rb") as src:
                copy_verified(src, combined, part["size"], part["sha256"])
        combined.seek(0)
        copy_verified(combined, dest, doc["size"], doc["sha256"])

def extract(root, objects, digest, out):
    if not HASH.fullmatch(digest) or digest not in objects:
        raise ValueError("Unknown object hash")
    record = objects[digest]
    name = Path(record["path"]).name
    if not name.startswith(digest + ".") or record["path"] != "objects/" + name:
        raise ValueError("Invalid object path")
    if record.get("mime", "").startswith("font/") or Path(name).suffix.lower() in (".woff", ".woff2", ".ttf", ".otf"):
        raise ValueError("Font objects are excluded from standalone export")
    out = out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    target = out / name
    if target.exists():
        with target.open("rb") as src, open(os.devnull, "wb") as sink:
            copy_verified(src, sink, record["size"], digest)
        return target
    with tempfile.NamedTemporaryFile(dir=out, delete=False) as tmp:
        temp = Path(tmp.name)
        try:
            archive = record.get("archive")
            if archive:
                candidate = local(root, archive)
                with tempfile.TemporaryFile() as reconstructed:
                    if candidate.is_file():
                        stream = candidate
                    else:
                        assemble(root, archive, reconstructed)
                        reconstructed.seek(0)
                        stream = reconstructed
                    with zipfile.ZipFile(stream) as pack:
                        member = pack.getinfo(record["path"])
                        if member.file_size != record["size"]:
                            raise ValueError("Archive member size mismatch")
                        with pack.open(member) as src:
                            copy_verified(src, tmp, record["size"], digest)
            else:
                direct = local(root, name)
                with tempfile.TemporaryFile() as reconstructed:
                    if direct.is_file():
                        with direct.open("rb") as src:
                            copy_verified(src, tmp, record["size"], digest)
                    else:
                        assemble(root, name, reconstructed)
                        reconstructed.seek(0)
                        copy_verified(reconstructed, tmp, record["size"], digest)
            tmp.flush()
            os.link(temp, target)  # atomic no-overwrite publication
        finally:
            temp.unlink(missing_ok=True)
    return target

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mirror", type=Path, default=os.environ.get("META_ASSETS_MIRROR"), required=not os.environ.get("META_ASSETS_MIRROR"))
    sub = parser.add_subparsers(dest="command", required=True)
    find = sub.add_parser("find")
    find.add_argument("query", nargs="*")
    get = sub.add_parser("get")
    get.add_argument("sha256")
    get.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    root = args.mirror.resolve(strict=True)
    doc = json.loads(local(root, INDEX).read_text(encoding="utf-8"))
    if doc.get("schema") != "meta-artifacts-cas-index-v1" or doc.get("visibility") != "private":
        raise ValueError("Unexpected CAS schema or visibility")
    if args.command == "get":
        print(extract(root, doc["objects"], args.sha256, args.out))
    else:
        projects = {}
        for sha, source in doc["html_sources"].items():
            label = source.get("filename", "")
            for obj in [sha] + source.get("asset_hashes", []):
                projects.setdefault(obj, []).append(label)
        for sha, item in doc["objects"].items():
            names = projects.get(sha, [])
            haystack = " ".join([sha, item["kind"], item["mime"], item["path"], *names]).casefold()
            if all(term.casefold() in haystack for term in args.query):
                print(json.dumps({"sha256": sha, "kind": item["kind"], "mime": item["mime"], "bytes": item["size"], "sources": names, "visibility": "private", "execution": "review-required"}, ensure_ascii=False))

if __name__ == "__main__":
    main()
