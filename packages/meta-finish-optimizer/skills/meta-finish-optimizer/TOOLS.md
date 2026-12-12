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
