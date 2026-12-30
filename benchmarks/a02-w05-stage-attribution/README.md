# W05 / per-pass paving isolation
Numeric/source diagnostic for an unchanged compact render pair. For all counts and exact hashes see stage-summary.json. No scene geometry, coordinates, fixture camera values, player models, private image or HTML included.

## Why a separate control?
An equality check between two builds with water transmission disabled is *not* equivalent to testing whether changing the water transmission setting changes a given pixel. The first control failed in 53 pixels (34 at RGB threshold 3, max 29); both original frozen inputs and that negative remain immutable. Do not relax thresholds or mark the full W05 criterion passed.

## Reproduce offline with authorized private fixtures
Supply BASELINE_HTML, CANDIDATE_HTML, ORIGINAL_GUARD (frozen guard JSON / camera), PRIOR_RECEIPT (paired compact verification JSON), PRIOR_NUMERIC_SUMMARY (stage-0 paired summary), OUTPUT_DIR (fresh private directory), CHROMIUM_PATH. Run node replay.cjs, then python compare-images.py. Node playwright and pngjs, Python NumPy and Pillow required. Use the Chromium version and SwiftShader backend from stage-summary.json. Do not publish the private screenshots/output directory.

The graphics hook changes only the existing material influence for selected draw calls, not the coverage/depth pipeline. It reads the bound draw framebuffer and original uniform, disables the local modification when the chosen pass requires it, and restores that uniform immediately. Exact neutral hooks, separate complete files, pinned before/after source frames, an actual material OFF control and a full-strength optical positive control guard against artifacts or cached targets. Report is limited to this camera, phase, version, renderer and quality.
