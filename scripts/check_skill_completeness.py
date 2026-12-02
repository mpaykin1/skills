#!/usr/bin/env python3
"""Check catalog completeness without claiming functional or visual validation."""
import json
import pathlib
import sys
root=pathlib.Path(__file__).resolve().parents[1]
catalog=json.loads((root/"catalog.json").read_text())
inventory=json.loads((root/"release-parity.json").read_text())
problems=[]
for p in catalog["packages"]:
    name=p["name"]
    for entry in set([p["skill"],*p.get("skills",[]),*p.get("additional_skills",[])]):
        if not (root/entry).is_file():
            problems.append((name,"missing skill file",entry))
    pkg=root/"packages"/name
    if not any(pkg.rglob("demo.html")):
        problems.append((name,"missing demo.html",str(pkg.relative_to(root))))
for item in inventory["packages"]:
    if item["repository_version"]!=item["live_version"]:
        problems.append((item["name"],"recorded release mismatch",str(item["repository_version"])+" != "+item["live_version"]))
for path in (
    "packages/music-skill/skills/music/scripts/vendor/composer.js",
    "packages/music-skill/skills/music/scripts/vendor/midi.js",
    "packages/music-skill/skills/music/scripts/vendor/musicxml.js",
    "packages/music-skill/skills/music/scripts/modular_riffs/js/generator.js",
    "packages/music-skill/skills/music/scripts/open_music/src/synth.js",
    "packages/casual-game-studio/skills/casual-game-studio/templates/pastel-blocks/vendor/tween.esm.js",
    "packages/casual-game-studio/skills/casual-game-studio/templates/pastel-blocks/models/pastel-bunny.bbmodel",
    "packages/voxel-atmosphere-engine/examples/playable/assets/moon_gate.glb",
    "packages/voxel-atmosphere-engine/examples/playable/assets/moon_crystals.glb",
    "packages/voxel-atmosphere-engine/examples/playable/fx/vendor/three.quarks.esm.js",
):
    if not (root/path).is_file(): problems.append(("runtime","missing checked resource",path))
for item in problems:
    print("FAIL",*item,sep=" | ")
print(f"{len(catalog['packages'])} catalog packages; {len(problems)} unresolved checks; functional tests separate.")
sys.exit(bool(problems))
