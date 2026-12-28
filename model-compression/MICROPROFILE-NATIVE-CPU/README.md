# MicroProfile native CPU transport diagnostic (optional, development only)

This is a source-only route joining Atlas Lithium's existing exact gzip/base64 packaging
gate to real native CPU profiling, not a game engine, renderer, GPU driver, optimizer,
or replacement for WebGL/browser/iPhone tests. No game code, model, owner reference,
capture HTML, raw trace, or binary is part of the published route.

Upstream **jonasmr/microprofile**, MIT © 2023 Jonas Meyer, pinned commit
`d95ba1c060eb7ffc0b178e6cb4e2c2da51de4683`:
https://github.com/jonasmr/microprofile/tree/d95ba1c060eb7ffc0b178e6cb4e2c2da51de4683
Its stb_sprintf dependency is pinned at
`af1a5bc352164740c1cc1354942b1c6b72eacb8a` (stb's dual MIT/public-domain terms;
the included license records both). No GPU timers, dynamic instrumentation, or
trace server at runtime. The upstream immediate file dump implementation requires
the webserver code to be compiled, but auto-start is disabled and the Linux
offline launcher denies socket/connection syscalls before exec. A platform
without this enforced mode is HOLD for this offline route.

## Reproduce
Development Linux CPU only. Supply g++17, system zlib development files, OpenSSL
development files, Python3 and libseccomp; do not install arbitrary upstream scripts.
```sh
python3 fetch-pinned.py upstream
sh build-native.sh upstream build
python3 test-guards.py build
python3 prepare-payload.py OWNER_AUTHORIZED_EXACT.html private-input
python3 run-paired.py private-input private-captures --build build --pairs 6 --iterations 24
```
Optional `--cpu N` only if CPU affinity is supported. Preserve owner-authorized
source, all output logs/captures and exact receipts locally/private. Do not publish
capture HTML, source hashes, original assets, or raw trace without authorization.
If the exact input does not use this one supported header/transport, or the native
codec produces different bytes, HOLD this route; never silently normalize the
actual game source or relax equality. The program verifies exact gzip, base64,
decoded compressed bytes, raw decompressed bytes and SHA256 on **each** iteration.
Fit the profiler to a real workload, not just its own overhead.

## Actual executed scope, 2026-12-28
The native equivalent of an existing 1,259,752-byte exact package workload using
zlib 1.3.1, OpenSSL 3.5.10, GCC 14.2.0 on Linux was compiled both ways.
The source gzip was 368,271 B and base64 491,028 B, all exact in both modes.
Six alternating paired runs with 24 measurements each gave 288 successful
end-to-end equality checks and 144 captured real per-stage frames. All timing
uses actual CPU execution. Median wall without/with profiler: 67.072/68.141 ms.
Median paired difference +1.22% wall/+0.90% CPU, range −1.87…+7.42% /
−1.85…+7.42%; observed noise prevents identifying isolated profiler overhead.
Native marker sums: gzip level 9 91.17%, inflate 6.35%, SHA256 1.31%, base64
encode/decode under 1% combined. Thus prioritize packaging compressor investigation
if build latency matters, not base64 rewrites. No compression-ratio, game FPS,
render quality or physical iPhone performance improvement was measured.
Actual source receipt and MicroProfile capture remain private.

The syscall trace was unavailable (ptrace blocked in the managed environment).
A separate actual capture succeeded under explicit seccomp socket denial after a
socket-creation negative. Two damaged exact expected inputs were rejected.
Do not treat this as proof of zero attempted syscalls, only evidence that the CPU
capture succeeds without network access. Do not integrate the profiling library
into mobile deliverables. Continue Atlas quality gates, preserve previous accepted
versions, and compare a new candidate with the actual baseline.

The packaged route itself was then rebuilt from seven verified upstream pins,
passed two true native synthetic positive modes and four damaged-gzip/base64
negatives, extracted the exact private inline bundle without running it, and
replayed 3 × 10 pairs (60/60 equality checks, 30 captured frames) under socket
denial. Gzip pack still dominated at 85.50% total; paired timing was noisier
(+6.62% median wall, range −11.93…+11.14%). This independent replay confirms
the diagnostic and bottleneck, not a fixed low-overhead guarantee.
