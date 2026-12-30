# R25 — bounded reversible local clock (verified scoped route)

Original META reusable control adapter and independent TemporalEngine test. Add a
negative local rate without changing global wall time, actor snapshots, source
geometry, renderer or unrelated zone clocks. Keep the host as sole owner of its
captured state and validators. On rewind, the retained oldest tick is a hard
boundary: auto-stop there (zero rate) and expose a clear UI state. If an actor
occupies a stopped obstacle's protected sweep envelope, reject every nonzero
rate until the actor has independently cleared the envelope. A moving gate is
never safe solely because its current height appears clear. Forward after a
rewind branches exactly once, deterministic event lifetimes and cycle reseeding
remain source-derived; never spawn duplicate events during replay.

- Run the generic original adapter test against the existing META temporal core:
  `node test-local-rewind.mjs PATH_TO/meta-time-core.mjs`.
- `proof.json` records actual owner-source CPU and two native orientation
  receipts separately from the generic adapter test. Time25 local rewind passed
  its scoped source route, including exact old route, real nearest local emitter
  before/after/return, true source gate and no global time side effects.
- The exact owner-source replay scripts (if present in the private skill only)
  expect the original Time18 runtime, protected HTML and previous source hash
  receipts in the existing project directory, and must fail before patching any
  different source. They never authorize acquiring a new asset. Run only on a
  user-authorized copy; keep Time18 unchanged.
- Native result is software Chromium/WebGL, not physical iPhone FPS, complete
  game acceptance, or new articulated-finger evidence. R19–R24 gesture tests
  remain HOLD independent of this verified gameplay mechanic.

Rights/provenance: the control adapter, patch, tests and proof are original
META-authored integration code. The demonstrated owner source game/GLB assets
are not included. Existing source transport may use MIT Meshoptimizer and other
already credited source dependencies; no third-party library implementation
or model is redistributed in this kit. Existing authorized hand source rights
and credits remain unchanged in private owner files. Do not ship protected
assets or copy another project's code without confirmed licensing.
