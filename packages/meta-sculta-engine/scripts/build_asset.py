#!/usr/bin/env python3
"""Offline, strict Sculta 0.4.7 asset export; no global installation."""
import argparse
import json
import shutil
import struct
import subprocess
import tempfile
from pathlib import Path

VERSION = "0.4.7"


def run(command, cwd):
    return subprocess.run(command, cwd=cwd, check=True, capture_output=True,
                          text=True, timeout=120)


def validate_glb(path):
    data = path.read_bytes()
    magic, version, size = struct.unpack_from("<4sII", data)
    if (magic, version, size) != (b"glTF", 2, len(data)):
        raise ValueError("Invalid GLB header")
    length, kind = struct.unpack_from("<I4s", data, 12)
    if kind != b"JSON" or length + 20 > len(data):
        raise ValueError("Invalid GLB JSON chunk")
    doc = json.loads(data[20:20 + length])
    if not doc.get("meshes") or not doc.get("nodes"):
        raise ValueError("Empty geometry")
    if doc.get("asset", {}).get("extras", {}).get("boolean_approximate"):
        raise ValueError("Approximate boolean")
    return doc


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--engine", type=Path, help="Existing native binary")
    args = parser.parse_args()
    source, output = args.source.resolve(), args.output.resolve()
    png = output.with_suffix(".png")
    if not source.is_file() or output.suffix.lower() != ".glb":
        parser.error("Existing source and .glb output required")
    if output.exists() or png.exists() or source in (output, png):
        parser.error("Refusing to overwrite existing files")
    if not output.parent.is_dir():
        parser.error("Output directory must already exist")
    if args.engine:
        command = [str(args.engine.resolve(strict=True))]
    elif shutil.which("sculta"):
        command = [shutil.which("sculta")]
    elif shutil.which("npx"):
        command = ["npx", "--offline", "--yes", "sculta-3d@" + VERSION]
    else:
        parser.error("Sculta 0.4.7 or cached npm package required")
    try:
        with tempfile.TemporaryDirectory(prefix=".sculta-", dir=output.parent) as directory:
            work = Path(directory)
            staged = work / "source.sculta"
            shutil.copyfile(source, staged)
            version = run(command + ["--version"], work).stdout.split()
            if version != ["sculta", VERSION]:
                raise ValueError("Expected Sculta " + VERSION + ", got " + " ".join(version))
            glb, preview = work / "asset.glb", work / "asset.png"
            run(command + ["eval", "--strict", "--out", str(glb),
                           "--render", str(preview), str(staged)], work)
            validate_glb(glb)
            if not preview.read_bytes().startswith(b"\x89PNG\r\n\x1a\n"):
                raise ValueError("Invalid PNG")
            # Exclusive creation prevents clobbering a concurrently produced asset.
            written = []
            try:
                for src, dst in ((glb, output), (preview, png)):
                    with dst.open("xb") as stream:
                        written.append(dst)
                        stream.write(src.read_bytes())
            except BaseException:
                for dst in written:
                    dst.unlink(missing_ok=True)
                raise
    except subprocess.CalledProcessError as error:
        parser.exit(1, "Sculta failed: " + (error.stderr or error.stdout or str(error)) + "\n")
    except (OSError, ValueError, struct.error, subprocess.TimeoutExpired) as error:
        parser.exit(1, str(error) + "\n")
    print(output)
    print(png)


if __name__ == "__main__":
    main()
