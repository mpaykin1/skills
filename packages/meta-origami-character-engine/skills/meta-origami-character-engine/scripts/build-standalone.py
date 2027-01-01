#!/usr/bin/env python3
"""Generate the offline demo using the pinned, installed npm dependencies."""
import argparse
from pathlib import Path
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
assets = root / "assets"
parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path, help="Output HTML path outside the skill source tree")
args = parser.parse_args()
output = args.output.resolve()
if root in output.parents:
    parser.error("Choose an output path outside the skill source tree.")
binary = assets / "node_modules/.bin/esbuild"
if not binary.exists():
    binary = assets / "node_modules/esbuild/bin/esbuild"
if not binary.exists():
    parser.error("Install pinned dependencies: cd assets && npm install")
with tempfile.TemporaryDirectory() as td:
    bundle = Path(td) / "bundle.js"
    subprocess.run([str(binary), "origami-engine.js", "--bundle", "--minify", "--format=iife",
                    "--legal-comments=inline", "--outfile=" + str(bundle)], cwd=assets, check=True)
    template = (assets / "origami-shell.html").read_text()
    assert template.count("/*BUNDLE*/") == 1
    js = bundle.read_text().replace("</script", "<\\/script")
    license_text = (assets / "RAPIER-LICENSE.txt").read_text().replace("--", "- -")
    result = template.replace("/*BUNDLE*/", js).replace("</head>", "<!-- Rapier license\n" + license_text + "\n--></head>", 1)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(result)
    print(output, output.stat().st_size, "bytes")
