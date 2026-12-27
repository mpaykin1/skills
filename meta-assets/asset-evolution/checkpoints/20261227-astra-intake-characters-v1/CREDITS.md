# Credits and third-party licenses

Grip School was built by [Astra](https://astra-games.ycombinator.com) for Jared Friedman.
Everything not listed here was made for this game (see [LICENSE](LICENSE) and
[LICENSE-ASSETS.md](LICENSE-ASSETS.md)). The full license texts of the bundled
libraries and fonts are in [data/notices.txt](data/notices.txt) and
[data/THREE-LICENSE.txt](data/THREE-LICENSE.txt), and the shipped `web/index.html` embeds them in a comment.

## Libraries (bundled in `web/`)

| Library | Used for | License |
|---|---|---|
| [three.js](https://threejs.org) r180, including GLTFLoader, KTX2Loader, SkeletonUtils and the WebGPU renderer | 3D rendering | MIT, Copyright © 2010–2025 three.js authors |
| [fflate](https://github.com/101arrowz/fflate) 0.8.2 (via three.js add-ons) | Unpacking the map data | MIT, Copyright © 2023 Arjun Barrett |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) decoder | Compressed meshes | MIT, Copyright © 2016–2026 Arseny Kapoulkine |
| [ktx-parse](https://github.com/donmccurdy/KTX-Parse) | KTX2 textures | MIT, Copyright © 2020 Don McCurdy |
| [zstddec](https://github.com/donmccurdy/zstddec) (via KTX2Loader) | Zstandard supercompressed textures | MIT, Copyright © Don McCurdy; embeds Zstandard (BSD, Meta Platforms) |
| [Basis Universal](https://github.com/BinomialLLC/basis_universal) transcoder (`web/assets/basis-r180/`, as distributed with three.js) | GPU texture transcoding | Apache 2.0, Binomial LLC |

Build and test tools (not shipped): [esbuild](https://esbuild.github.io) (MIT), [Playwright](https://playwright.dev) (Apache 2.0), [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) (MIT), [linkedom](https://github.com/WebReflection/linkedom) (ISC), [koffi](https://koffi.dev) (MIT), [webgpu (Dawn for Node)](https://github.com/dawn-gpu/node-webgpu) (BSD-3-Clause).

## Map and geographic data

- **OpenStreetMap.** Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived databases in `data/` (`city.json`, `bay.json`, `fronts.json`, `walks.json`, `signal-nodes.json`, `signals/*.osm` and related files) and the terrain and building textures generated from them are made available under the ODbL. The route follows OSM relation 1959009.
- **DataSF** (City and County of San Francisco): [Building Footprints](https://data.sf.gov/d/ynuv-fyni), [Street Centerlines](https://data.sf.gov/d/3psu-pn9h) and the [Street Tree List](https://data.sf.gov/d/tkzw-k3nq), published under the [ODC Public Domain Dedication and License](https://opendatacommons.org/licenses/pddl/1-0/).
- **Elevation**: [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) (Terrarium format), which include USGS elevation data (public domain) among other sources.

See [data/README.md](data/README.md) for exactly how each layer was derived, and which published facts (bridge dimensions, tower heights, grades) informed the modelling. No photographs or third-party images are shipped.

## Characters

- [MakeHuman Community MPFB 2](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data): the HM08 base mesh, modelling and expression targets, helper landmarks and game-engine weights used to build the people. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) per the project's [license terms](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md).
- [MakeHuman system assets, CC0 edition](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip): starting skin colours, remapped and repainted. CC0 1.0.
- Lou Moreno and all the riders are fictional characters.

## Fonts

No third-party font files are bundled. The game's two webfonts are original. Some glyphs are rasterized into textures:

- [DejaVu Serif](https://dejavu-fonts.github.io/) (Bitstream Vera license; DejaVu changes public domain): sign lettering on Car 27.
- [Lato](https://www.latofonts.com) by Łukasz Dziedzic (SIL Open Font License 1.1): sign lettering on Car 27.
- [Liberation fonts](https://github.com/liberation-fonts/liberation-fonts) (SIL Open Font License 1.1): print on the ticket prop.

## Sound and voice

All sounds are synthesized in the browser by `src/audio.js`; no recordings are used. Lou's spoken lines use the browser's Web Speech API, so the voice comes from your device.

## References (informed the design, nothing copied)

Muni's 1976 "Instructions for Cable Car Operation" as transcribed at [cable-car-guy.com](https://www.cable-car-guy.com/html/ccinstructions.html); [Market Street Railway's Car 27 profile](https://www.streetcar.org/cablecars/27-no-27-muni-maroonlight-blue/); [the Cable Car Museum's grip overview](https://www.cablecarmuseum.org/the-grip.html). These are not included in the repo.
