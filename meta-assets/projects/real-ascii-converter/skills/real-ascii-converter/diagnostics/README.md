# CPU geometry and animation tools

Use `npm ci --ignore-scripts` with the package lock. The island build uses Three.js r160 and esbuild. Keep a single Three.js instance in a game bundle. Three Mesh BVH 0.8.0 and Quarks 0.12.0 accept r160. Quarks, Spector.js and WebGL Lint are installed diagnostics or integration candidates and are outside the island bundle.

Run `node optimize-glb.mjs source.glb candidate.glb` to reorder mesh data offline with glTF Transform and meshoptimizer. The Blender 4.3.2 default cube export exercised this path. The command keeps the input bytes when the candidate grows. Inspect materials, animation channels, morph targets and extension metadata before adopting a candidate for a production asset. The independent `static-bvh.mjs` raycast adapter was checked against ordinary Three.js raycast with identical geometry indexes.

Get the versioned source archives from [ACL v2.1.0](https://codeload.github.com/nfrechette/acl/tar.gz/refs/tags/v2.1.0), [RTM v2.2.0](https://codeload.github.com/nfrechette/rtm/tar.gz/refs/tags/v2.2.0) and [Ozz 0.16.0](https://codeload.github.com/guillaumeblanc/ozz-animation/tar.gz/refs/tags/0.16.0). Check the archive names and hashes in `native-sources.sha256` before extraction.

Run the independent ACL check with GCC and the extracted header trees.

```sh
g++ -O2 -std=c++17 -Iacl-2.1.0/includes -Irtm-2.2.0/includes /path/to/diagnostics/acl-smoke.cc -o acl-smoke
./acl-smoke
```

Build Ozz with CMake 3.31.10 and convert the upstream sample in a clean output directory.

```sh
cmake -S ozz-animation-0.16.0 -B ozz-build -DCMAKE_BUILD_TYPE=Release -Dozz_build_fbx=OFF -Dozz_build_samples=OFF -Dozz_build_tests=OFF -Dozz_build_howtos=OFF -Dozz_build_postfix=OFF
cmake --build ozz-build --parallel 4
mkdir verify-ozz
cd verify-ozz
../ozz-build/src/animation/offline/gltf/gltf2ozz --file=../ozz-animation-0.16.0/media/gltf/khronos/rigged_simple.gltf
```

ACL and Ozz each take original tracks on their own path. The island uses authored procedural and sprite animation paths and receives neither codec. Compression of a production skeletal clip requires a baseline with the same source tracks, poses and timing.

Basis Universal was built from [v2_50](https://codeload.github.com/BinomialLLC/basis_universal/tar.gz/refs/tags/v2_50) with OpenCL and examples disabled. The encoder made a validated KTX2 candidate from the game's 64×16 water strip. It measured 587 bytes versus 602 bytes for the original PNG. The current island keeps the PNG because decoder overhead and filtering compatibility have yet to be validated.

```sh
cmake -S basis_universal-2_50 -B basis-build -DCMAKE_BUILD_TYPE=Release -DBASISU_OPENCL=OFF -DBASISU_EXAMPLES=OFF
cmake --build basis-build --parallel 4
basis_universal-2_50/bin/basisu -ktx2 -no_multithreading -file input.png -output_file candidate.ktx2
basis_universal-2_50/bin/basisu -validate -file candidate.ktx2
```

The [Material Maker 1.8 Linux release](https://github.com/RodZill4/material-maker/releases/download/1.8/material_maker_1_8_linux.tar.gz) was unpacked and its executable returned a version. Production ASCII material export remains open.

## Island jump and save parity

Build `original.html` with the `baseline` mode of `build-isle.mjs` and place the published ASCII demo beside it as `converted.html`. Serve the pair locally with `python -m http.server 4193 --bind 127.0.0.1 --directory /path/to/pair` and run `node diagnostics/check-isle-parity.cjs` from the skill directory. The script uses installed Chromium with software WebGL, exercises jump and landing, verifies a game-created save survives a reload, then seeds a marker into the save to check that the running quest reads it. Browser requests to external origins are blocked during the check.

## Three.js mobile and shader regression

Run `node diagnostics/check-isle.cjs demo.html` with installed Chromium and Playwright Core. This serves only the chosen HTML over loopback, runs the bundled game on SwiftShader, checks linked WebGL programs, verifies joystick movement and jump input, and samples framebuffer chroma in all three graphics modes. Both viewports use touch emulation. A complete pass leaves physical-device performance and full gameplay acceptance open.
