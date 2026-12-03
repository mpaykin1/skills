# Grange runtime verification — partial

- Source pinned: [assemble.py original](https://github.com/mpaykin1/skills/blob/0d13433f3d41f6e8efb3006c00b0818bf5bb9dd8/packages/grange/skills/grange/scripts/assemble.py), blob 9c31246fd1cf924f8fbe00df9d54ba549d69758f. Local copy matched git blob exactly.
- Actual local execution with four temporary synthetic RGBA frames (32×32; not game art or reference assets): `python3 assemble.py frames result125.gif --ms 125` originally reported 125 ms but Pillow decoded all frames at 120 ms. Fixed: reject durations unrepresentable in GIF (10 ms granularity, 10–655350 ms); validate decoded duration per frame.
- Patched blob af04b3ed8d0790275c9e2726ef9ebe985f3b28f6. `python3 assemble.py frames fixed.gif --apng --ms 130` succeeded: GIF and APNG each 4 frames, 130 ms each, valid transparent alpha; APNG RGBA exactly matched all four input frames. `python3 assemble.py frames reject.gif --ms 125` rejected with exit code 2. Local Pillow getdata deprecation warning remains; no execution error.
- Package tree contains no demo.html; reference car-style.png excluded in catalog. Direct git checkout blocked by DNS; text files available via GitHub connector. Original visual/reference verification, other scripts, browser, and GitHub Actions remain unverified. No claim of full package PASS.
- Progress branch/PR: https://github.com/mpaykin1/skills/pull/169
