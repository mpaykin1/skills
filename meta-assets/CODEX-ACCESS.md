# Shared META ASSETS for GPT and Codex

Entry point: [shared-index.json](shared-index.json). It references the existing source index and routes, and identifies newly exported exact original code. Search from repository root:

```sh
python3 meta-assets/scripts/find_shared.py ASCII --available
python3 meta-assets/scripts/find_shared.py animation --available
```

Use Python 3.9+. Search is read-only and verifies Git blob hashes against local files. A match is not approval or runtime validation. Review dependencies, rights and compatibility before importing.

The private CAS v6 contains 1819 unique objects; these are inventory counts, not GitHub availability. This first export contains six original code files from five Real ASCII archives. Binary assets still require a byte-transfer mechanism and rights screening. Never claim that an index is a payload. Do not export embedded fonts, secrets, or third-party material without appropriate rights (font files are excluded from this export).

For Codex in another project, make the approved skills checkout available alongside the project and read its AGENTS.md and this index. Preserve the protected main/meta6 rule. New useful work must be saved as an immutable candidate in an authorized branch with a hash and index entry; when ChatGPT Library access exists, preserve the originals there too. Do not create an independent library or claim dual-write if one side was unavailable.
