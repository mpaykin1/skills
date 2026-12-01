# xatlas CPU — pinned upstream provenance

UV atlas engine: https://github.com/jpcy/xatlas
Engine revision checked: f700c7790aaa030e794b52ba7791a05c085faf0c (MIT, Jonathan Young).

Python binding: https://github.com/mworchel/xatlas-python
Binding revision: 64bbecad2db3e01767d28f8ad6f41f6fbdb04db3 (MIT, Markus Worchel).
PyPI version: `xatlas==0.0.11` (2025-07-04).

Run `python scripts/download_xatlas_source.py --dest vendor/xatlas-python` to
checkout pinned original source with submodules. Or run
`python scripts/install_xatlas_cpu.py --install` to obtain the published CPU
wheel. Both require working network or an appropriately populated local cache.

Only the license notices and independently authored adapters are bundled here;
C++ upstream library and its compiled Python extension have NOT been copied.
Direct GitHub and PyPI downloads failed in ChatGPT runtime due DNS resolution.
No GPU/CUDA required by xatlas, but separate Blender + xatlas installations
and glTF-Validator must be available for end-to-end character GLB production.
