# R-meta-finish — NEXT

- Claim acquired atomically; source read: META FINISH 1.8.5, release `pluginrel_6b10ee60d99481919a6ffbb84ab70f02`. Existing abbreviated primitives block at end, fixed-screen block absent.
- Prepared exact guarded update to 1.8.6 in `apply-meta-finish.mjs` (only canonical public rules; no private plugin source copied into GitHub). Both base64 ZIP and data URL archive submission rejected `INVALID_ARGUMENT`; readback confirms 1.8.5 unchanged. Not done.
- NEXT: fetch current plugin source/release; if still 1.8.5, run `node apply-meta-finish.mjs <unpacked-current-release>`; zip only `skills/meta-finish/SKILL.md`, `plugin.json`, `.codex-plugin/plugin.json`, use a supported host-uploaded archive reference with expected_release_id. Reread release and verify exact blocks once and unchanged remaining files. Only after success create done branch. If version changed, inspect rather than overwrite.
- T13 and other earlier claim branches were occupied; connector has no ref deletion operation, so did not touch their work branches.
