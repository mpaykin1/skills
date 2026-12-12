# UAA-INPUT-001: Under and Above keeps walking after touch capture is lost

The accepted owner runtime was used to reproduce this problem; the original remains unchanged. After a touch moves the stick, force loss of that contact's capture in real Chromium and move the contact again. The old game leaves the stick active. On the fixed version, loss clears the stick and zeros its axis; a lost camera touch stops rather than adding inertia. Normal releases retain camera inertia. Platform pauses clear live controls.

Reconstruction: based on owner source underwater-sumerek/index.html (SHA256 52c67eb573587555434f7a9f97b7c6bd93b2b9d05c57e44455accfe876b6a8bd), 58 matching owner model JSON Git blobs, original Three r160, independently authored RU/EN support and a Playgama Bridge 2.5.1 adapter. No platform-hosted wrapper or secrets used in the archive. The existing Playgama save key under_above_v1 remains intact. A failed first read forbids writes rather than overwrite existing progress.

Evidence: native Chromium touch (not physical iPhone); real local Bridge save and reload; seeded portal entry and progression state; assisted position with normal hold-jump input for surfacing. See triage/test-under.cjs and triage/save-under.test.mjs. Download the author assets and exact shipped build separately; candidate and owner structure expected by the test is described in the source.
