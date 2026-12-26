"""Run the same builder from Python or Blender's embedded interpreter."""

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path


def build_args(script: str, *, textures: bool = False) -> argparse.Namespace:
    embedded = "bpy" in sys.modules
    argv = sys.argv[1:]
    if embedded:
        argv = argv[argv.index("--") + 1 :] if "--" in argv else []
    parser = argparse.ArgumentParser(prog=Path(script).name)
    parser.add_argument("--renders", type=Path, help="Write inspection renders to this directory")
    if textures:
        parser.add_argument("--skip-textures", action="store_true", help="Reuse the WebP pack")
    args = parser.parse_args(argv)
    if textures and (not args.skip_textures or args.renders) and not shutil.which("cwebp"):
        parser.error("Cirrus textures and renders require cwebp on PATH")
    if embedded:
        sys.path.insert(0, str(Path(script).resolve().parent))
        return args

    binary = shutil.which(os.environ.get("BLENDER_BIN", "blender"))
    if not binary and sys.platform == "darwin" and "BLENDER_BIN" not in os.environ:
        binary = shutil.which("/Applications/Blender.app/Contents/MacOS/Blender")
    if not binary:
        parser.error("Set BLENDER_BIN to the Blender executable or put blender on PATH")
    command = [binary, "--background", "--factory-startup", "--python-exit-code", "1"]
    raise SystemExit(subprocess.call([*command, "--python", script, "--", *argv]))
