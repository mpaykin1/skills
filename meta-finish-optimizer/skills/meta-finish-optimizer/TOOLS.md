# Tool pipeline
Implemented local analysis: NetworkX and jsonschema, pinned in requirements.txt. Runtime install only if approved available environment supports it. Additional candidates (not installed by the package):
- https://github.com/jqlang/jq — project JSON extraction; pair with schema validation.
- https://github.com/BurntSushi/ripgrep — authorized source discovery; do not confuse matching text with completion.
- https://github.com/astral-sh/uv — dependency resolution and lockfiles; pair with Ruff https://github.com/astral-sh/ruff.
- https://github.com/rhysd/actionlint — GitHub Actions static validation before execution.
- https://github.com/microsoft/playwright — browser smoke checks of actual HTML, when available.
- https://github.com/gitleaks/gitleaks — scan public-safe candidate diffs before commit; never upload private ledger.
Each candidate: identify blocker → check compatibility/license → pin exact revision → isolate → compare → preserve or roll back. No extra orchestration engine until a measured coordination bottleneck warrants it.
