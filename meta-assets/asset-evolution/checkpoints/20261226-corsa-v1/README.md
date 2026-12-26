# META Asset Evolution — checkpoint 20261226-corsa-v1

## Vehicle module — candidate
Source [Strada](https://github.com/Leonxlnx/Strada/tree/49c6e860c5370dbeac152e8b1a59f57cb88c219a), original assets MIT, see LICENSE. 
- `models/corsa-hd.car.gz`: exact source 0.car after gzip (3,005,596 → 1,356,317 bytes, 54.87% smaller). 
- `models/original.car.gz`: exact source 0-lite.car after gzip (189,356 → 87,137 bytes).
- `models/{grand-tour,club-sport,fastback}.glb`: structural derivatives of upstream lite geometry. Wheelbase, roof and overhang vary; original index structure preserved. Native derivatives retain material slots. GLB uses approximate PBR and is not a photometrically identical render. Mobile LOD comes from upstream, visual match not measured.
- Run `python evolve.py INPUT.car OUTPUT --profile grand-tour`; NumPy required. Exact original editable Blender source is at pinned [Verona.blend](https://github.com/Leonxlnx/Strada/blob/49c6e860c5370dbeac152e8b1a59f57cb88c219a/art/Verona.blend), requires compatible Blender 5.2. Not a game or full interior/damage system.

Priority: monsters → characters → castles → houses → mechanisms → trees → lanterns → vehicles. Preserve existing vehicle output; do not expand until its turn.