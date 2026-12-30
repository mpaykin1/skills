# R16 exact standalone transport improvement

Recompress only the exact existing encoded byte pack (Zstandard level 20, unchanged base125 and existing fzstd MIT decoder). Use generic repack-meta-envelope.py on an authorized exact META source envelope; never overwrite originals. Actual R15 20,591,421 B to R16 20,021,285 B, saving 570,136 B (2.77%). All five source-region bytes and main runtime identical, encoded and reconstructed CRCs identical, raw 35,105,344 B identical. Exact replay except optional version title. Existing full-content fzstd allocation remains the same; the frame window changes from 4 MiB to 32 MiB, but no separately allocated window in this decoder path. No physical-device memory or FPS claim.

Actual native Chromium/SwiftShader in landscape and portrait: 15 fixed frames each pixel-identical versus R15, all 38 captures with independent wrist/digit and real inputs, zero JS/HTTP/GL. Preserve original CC BY source assets and R14 HQ. This pass changes transport only, does not claim lossless relative to original 2K masters or new finger gestures. Stronger thumb opposition candidates failed inbetween strain and remain separate experimental work.

Private source/art is not included. Use the receipt for scoped measurements.
