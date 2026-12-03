# T-improve-pages-verifier

- Candidate read-only live Pages gate saved: https://github.com/mpaykin1/skills/commit/8122f382402143933797d3349240a20fafff8fbd . No T13 workflow or site changed.
- NEXT: run Node 22 syntax check and controlled HTTPS test cases (exact bytes, stale bytes, 404, redirect, timeout); then independently review and open PR to lab/real-ascii-converter-v010. Integrate only after T13 owner accepts; checkout lab code in publish job, call node diagnostics/verify-published-pages.mjs GREEN after branch Pages build. Never claim publication from push alone. No actual live page or tests verified yet.
