# Bloom: Woolen World

An ivory yarn ball unwinds the title and knits a valley into place. Follow Pip across the stitched bridge, jump to call the koi, and coax a doorway out of the windmill. On the other side, wake Luna and fly through Lantern Wood.

![The 3D title screen with twisted wool lettering, a butterfly and a ball of yarn](Docs/Title.png)

Bloom is a short, playable 3D game by Pallav Agarwal, built with Astra, Blender and Unreal Engine. This source edition uses the modeled yarn title and synthesized footsteps, water, wind and bells. The separate illustrated cover and recorded soundtrack from the walkthrough are omitted.

## Build on Apple Silicon

The game targets macOS, arm64 and Metal SM6. The development machine was an M3 Max with Xcode 27.3, Unreal Engine 5.8.2, Blender 5.2.1 and Python 3.12. Install these separately, including the Xcode Metal toolchain. The keyboard labels use the local Avenir Next font. Allow space for several gigabytes of generated content plus Unreal's build and shader caches.

Run these commands in a short path without spaces. If Blender is already on your PATH, skip the first export. If Unreal is installed elsewhere, set `UE_ENGINE_DIR` to its **Engine** folder.

```sh
git clone https://github.com/PallavAg/bloom-woolen-world.git
cd bloom-woolen-world
export PATH="/Applications/Blender.app/Contents/MacOS:$PATH"
export UE_ENGINE_DIR="/Users/Shared/Epic Games/UE_5.8/Engine"
python3.12 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
BuildTools/rebuild.sh all
BuildTools/engine.sh play
```

Close the editor before rebuilding. The first build compiles the C++ module, sculpts both worlds in headless Blender, bakes lighting, creates materials and imports 25 sound effects. It also checks windmill clearance. The first launch can take time while shaders compile. On later runs, use just `BuildTools/engine.sh play` or open `Bloom.uproject` and press Play. The engine's Entry map starts empty. Bloom builds the stage at runtime.

## Play

Press **Space** at the title. Follow the river to the mill, then jump near the door. Cross the ring of flowers and hop at the cottage to take flight. Watch for the **Release** prompt near the moon.

| Keys | On foot | On Luna |
| --- | --- | --- |
| W / S | Follow the path or turn back | Speed up or slow down |
| A / D | Move sideways | Bank left or right |
| Shift or F | Hold to run or toggle running | Boost while moving forward |
| Space | Jump, bloom or interact | Beat wings or release the lantern |
| Q / E | Look around | Look around |

The arrow keys also move. **H** toggles hints, **R** returns to the title, and **Esc** quits.

## Inside the project

- [Sculpture](Art/loom.py) builds yarn, seams, fiber geometry and dye attributes. [The puppet](Art/puppet.py) supplies Pip's animation poses.
- [The lighting bake](BuildTools/soak.cpp) samples the geometry. [Material generation](BuildTools/materials.py) wires the shader files in `Art/` into Unreal materials.
- [The stage](Source/Bloom/BloomStage.cpp) loads the meshes. [Flowers](Source/Bloom/Flowers.cpp), [the portal](Source/Bloom/Threshold.cpp) and [flight](Source/Bloom/Silkwind.cpp) handle the journey.
- [The build script](BuildTools/rebuild.sh) can regenerate individual parts with `geometry`, `fibres` or `sound`. Run `masters` after geometry to export additional editable Blender scenes. Save edits separately before regenerating.
- For a local Mac package after a full build, run `BuildTools/rebuild.sh identity` and `BuildTools/package.sh Development`. Look under `Work/Package/Mac/`.

### Replay the route

With FFmpeg and its libx264 encoder installed, run the following from the project root after building.

```sh
BuildTools/film.sh Walk 30 74 24
```

The pilot sends key events to the offscreen game viewport. It records only that viewport, without audio. The 74-second video, route data and log go in `Work/Walk/`. Check the import logs in `Work/Materials.log` and `Work/SoundImport.log` if a build fails.

## License

The original Bloom source, procedural art scripts and documentation are available under the [MIT License](LICENSE). Unreal Engine, Blender, macOS fonts and other external tools retain their own licenses. The repository contains no engine distribution, font files or prebuilt game.
