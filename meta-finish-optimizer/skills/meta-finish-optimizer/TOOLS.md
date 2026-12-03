# Tool pipeline v1.3.0
Implemented and exercised on the authorized local ledger:
- NetworkX 3.6.1, jsonschema 4.26.0: existing read-only graph/schema checks.
- ripgrep 14.1.1: preflight import discovery, explicit directory only.
- jq 1.7: independent JSON structural/count crosscheck.
- uv 0.10.0: offline invocation using the available Python environment, not a new install.
- Playwright 1.57.0 + system Chromium: local browser smoke with in-memory HTML and file input, no network requests.
Pending (not installed or executed here): Ruff, actionlint, Gitleaks. No network access in current environment. On authorized runtime: inspect upstream release/license, pin and verify binary, use Ruff only on Python, actionlint on actual changed workflow, Gitleaks on candidate public diff; do not substitute weaker checks and call them equivalent. Only adopt after measured benefit; no paid APIs, servers, or GPU. See original upstream repos: https://github.com/astral-sh/ruff, https://github.com/rhysd/actionlint, https://github.com/gitleaks/gitleaks.

Reconciliation proposals use Python hashlib SHA-256, exclusive file creation, NetworkX and JSON Schema. Ruff offline cache lookup failed; actionlint and Gitleaks are unavailable in this runtime. Do not substitute or pretend installation.

New: `gate.py` uses hashlib SHA-256 and exact recomputation to reject stale or altered proposals. `metrics.py` uses Python statistics and time intervals; does not fabricate missing measurements. Remaining binaries must be obtained from an authorized runtime, not assumed installed.

New: independent.py uses existing NetworkX dependency traversal to isolate affected projects and read-only preparation candidates. No new external tool installed.

## Catalog integration checks in the Codex workspace

Ruff 0.15.4 and Gitleaks 8.30.0 ran from verified official downloads with MIT licenses. Ruff checks the catalog integration script. Gitleaks checks the staged public patch before publication. Run from the repository root:

```sh
ruff check meta-finish-optimizer/tools/embed_catalog_entry.py
git diff --cached --no-ext-diff | gitleaks stdin --redact
```

For Ruff, the official PyPI Linux x86-64 wheel SHA-256 is `451a2e224151729b3b6c9ffb36aed9091b2996fe4bdbd11f47e27d8f2e8888ec`. For Gitleaks, the official Linux x64 archive SHA-256 is `79a3ab579b53f71efd634f3aaf7e04a0fa0cf206b7ed434638d1547a2470a66e`. Run actionlint when a workflow changes.
