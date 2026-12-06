# Real ASCII · Elven Kingdoms

Open `elven-kingdoms.html` directly in a browser or serve this directory over HTTP. The HTML includes the models, shaders and worker code. Drag to orbit, Shift-drag to pan, and scroll to zoom. Touch controls and keyboard shortcuts are preserved.

The WebGL2 path renders instanced geometry and reflections to low-resolution buffers. It shares model buffers, samples a world-space material map for land and water, and uses a packed glyph-composition texture with partial uploads and reduced-resolution glow. The tile worker generates islands, and the existing CPU renderer is available with `?cpu=1`. The built-in models use bounded 16-bit coordinates, with maximum component quantization error below 0.00035 world units.

The game retains triangulated terrain relief and reads the geometry buffers back for CPU glyph styling. Some animations still use JavaScript, distant animated objects still use mesh LOD, and rendering still makes some temporary allocations. The sample keeps the original geometry and gameplay behavior while changing the rendering path. This example is a standalone integration of the optimization rules.

## Performance check

Open `elven-kingdoms.html?benchmark=1`. After five seconds of warmup, the page measures six seconds each with the camera still and rotating. It displays FPS, p95 frame interval, frames over 50 ms, the glyph grid and the render path. It publishes the report as `globalThis.elvenBenchmark` for automation. The gate expects at least 28 FPS idle and 55 FPS moving, p95 at or below 40 and 25 ms respectively, and zero frame intervals over 50 ms.

Chromium 156 with SwiftShader, a 390 × 844 CSS-pixel viewport and 4× CPU throttling measured 7.0 FPS idle and 4.6 FPS rotating. That run failed the performance gate. Testing on a physical low-end phone is still pending. The adaptive grid reduced glyph density in that load test.

The source HTML decreased from 2,021,587 to 1,607,552 bytes. With gzip it decreased from 792,227 to 744,867 bytes.
