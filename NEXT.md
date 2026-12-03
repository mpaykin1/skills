# T-improve-live-pages-byte-gate

- Step 1: added isolated diagnostics/check-live-pages.mjs; verifies every gated artifact against actual public HTTPS bytes, rejects missing indexes, invalid paths, redirects, HTTP errors and stale content. Commit: current branch HEAD (this commit).
- No changes to T13, lab, main, gh-pages or accepted Island. Uses the real-ascii-auto path from T13 commit 6d86acad437ffcb70aef3b7850bdc804ee35257c.
- NEXT: run Node syntax check and mock-fetch positive/negative tests (stale bytes, 404, missing index); then open PR to lab. After T13 publication, run node diagnostics/check-live-pages.mjs with the downloaded real-ascii-daily-green artifact. Do not call a green build or push a verified publication. T13 still needs a verified Pages build trigger. No live run or visual verification claimed.
