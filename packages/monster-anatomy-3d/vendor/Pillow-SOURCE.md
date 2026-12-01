# Pillow 12.3.0 source and license

Official project: https://github.com/python-pillow/Pillow
Official stable release: https://pypi.org/project/pillow/12.3.0/
Git tag: `12.3.0`, commit `bb1d8e8ab8d29048624d96e3ee53cecf7c13d13d`.
License: MIT-CMU; see `Pillow-UPSTREAM-LICENSE.txt`.

The external package is **not** redistributed in this skill ZIP. This skill
bundles original CPU adapter scripts and an optional pinned source checkout
helper. Install official package with `python scripts/install_pillow_cpu.py --install`
(Windows / Linux / macOS, CPU; Python >=3.10).

The Pillow 12.3.0 library **was installed and used to render PBR PNG textures
from a synthetic UV-mesh fixture** when this skill was assembled. Blender
integration and real final animated GLB were not executable in this environment.
No CUDA or video GPU dependency is used by these original bridge scripts.
