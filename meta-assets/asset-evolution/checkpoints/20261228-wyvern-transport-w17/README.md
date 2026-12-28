# W17 — exact standalone ASCII transport (Tailfin MIT)

W17 preserves every prior W16 asset byte, including the exact original gzip runtime and all 26 compressed original streams per standalone. No topology, geometry, material, skinning, correction or motion is modified. This is a transport improvement, not a new mesh generator or a new animation. The four original authored families remain distinct.

Source is W16 `#402` (`1d1cbf9b850b12484d98b9cfa651482e548e9ea6`), exact recovery `libfile_70bcf28d21388191a40aea859b50ebb9`, SHA256 `30dd4315fc4efcac000987d47fdd3f8ae078053ae35671699729944907a78cfd`. All 824 manifest entries validated. Tailfin source MIT Felix Yang pinned `905a6323d50ffa571c5c6c0ee0d68885c08521a6`; prior license unchanged. W16 source HTML is in the Library and rebuilt via W16 recipe. The W17 packer consumes those exact four HTMLs after reconstruction.

Base91 alphabet uses ASCII 33–126 excluding double quote, reverse slash and `<`. Two characters encode 13 or 14 bits; raw HTML script JSON has no escaping overhead. All 26 original binary streams require exact encoded length, decoded length and CRC32 before use. SHA256 of every original binary stream and runtime script is independently verified in Node and browser. CRC32 detects transport corruption; not a cryptographic authenticity guarantee, source SHA remains authoritative. The pack shim restores literal original base64 API (no geometry code change). This enables stable unmodified worker paths as prior. A later runtime-direct binary route is not necessary for this bounded pass, and would require startup/performance verification.

Run from recovery root:
```
# Build W16 exactly according to w16/README.md if original HTML files absent.
python w17/pack.py
(cd w17 && node verify.cjs)
# Sequential native Chromium, not parallel with other city jobs.
(cd w17 && node offline/verify_pairs.cjs)
# Diagnostics runtime only: appends isolated model inspection to exact W16 runtime source,
# not included in delivered HTML. Original runtime is byte verified before instrumentation.
(cd w17 && ../w8/tools/esbuild-local/node_modules/.bin/esbuild offline/diagnostic-runtime.mjs --bundle --format=iife --minify --outfile=offline/diagnostic-runtime.bundle.js)
(cd w17 && node offline/verify_diagnostic.cjs)
(cd w17 && for n in Ironback Needlewing Crownback Reedclaw; do node offline/verify.cjs "$n" || exit; done && node offline/verify_auto.cjs)
```

Goal <500,000 bytes for each full standalone remains open. Do not replace exact W16 recovery with partial candidates. Do not claim physical iPhone, new authored motion, actual gameplay collider, improved startup time or novel artistic variants. Native comparisons are CPU Chromium SwiftShader; not physical iPhone Safari/WebKit.
