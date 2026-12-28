#!/usr/bin/env python3
"""Rebuild the exact Saltlamp Row v12–v17 candidates from the owner's v11."""
from pathlib import Path
import argparse
import hashlib
import subprocess
import sys
import tempfile
import zipfile

SCRIPTS = Path(__file__).resolve().parent / "skills/meta-infinite-parkour-engine/scripts"
BASE_HASH = "e49baba0efa1506b68faf0a5a89d92bf452c97c5607a3aa7a52893c29047f6cb"
STEPS = [
    ("tram_candidate", "b4280185a39f311bd354d886a95130b78602656b7a901cbfc89dd1e284c93f7d"),
    ("market_candidate", "54bf443fcc81180f6059e691aa1fdd050a2de4cd898b99fd66bb70f3d1535db3"),
    ("swing_candidate", "fc49ccac74d98129fc2df998617f79238ccd92993e2e6bff152935116d37da0d"),
    ("roof_network", "69886fa73b45a2b78ea6a2746c1f49295da9744535da2f34b3d029f24a86873b"),
    ("air_water", "6337143a71f35699b99736c4dde82d52e30f03f3dab00d53337ab30fee38d58b"),
    ("stream_city", "551d34aedc8e609ace73acc9a6ca11406f3ca65f204b5fc1fec414224afe6fef"),
]

def verify(data, expected, name):
    actual = hashlib.sha256(data).hexdigest()
    if actual != expected:
        raise SystemExit(f"Hash mismatch: {name}: {actual}; expected {expected}")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Original ZIP or v11 index.html")
    parser.add_argument("--out", type=Path, default=Path("build"))
    args = parser.parse_args()
    source = args.source.resolve(strict=True)
    if zipfile.is_zipfile(source):
        with zipfile.ZipFile(source) as archive:
            data = archive.read("index.html")
    else:
        data = source.read_bytes()
    verify(data, BASE_HASH, "v11")
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    names = [f"Saltlamp-Row-Parkour-v{i}.html" for i in range(12, 18)]
    if any((out / n).exists() for n in names):
        raise SystemExit("Choose a new output directory; no outputs will be overwritten.")
    with tempfile.TemporaryDirectory(prefix="saltlamp-") as temp:
        folder = Path(temp)
        previous = folder / "v11.html"
        previous.write_bytes(data)
        for (step, expected), name in zip(STEPS, names):
            next_file = folder / name
            subprocess.run([sys.executable, str(SCRIPTS / f"apply_saltlamp_{step}.py"),
                            str(previous), str(next_file)], check=True)
            verify(next_file.read_bytes(), expected, name)
            previous = next_file
        for name in names:
            with (out / name).open("xb") as target:
                target.write((folder / name).read_bytes())
    print(out / names[-1])

if __name__ == "__main__":
    main()
