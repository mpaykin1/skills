# Shared META ASSETS for GPT and Codex

Entry point: [shared-index.json](shared-index.json). It references the existing source index and routes, and identifies newly exported exact original code. Search from repository root:

```sh
python3 meta-assets/scripts/find_shared.py ASCII --available
python3 meta-assets/scripts/find_shared.py animation --available
```

Use Python 3.9+. Search is read-only and verifies Git blob hashes against local files. A match is not approval or runtime validation. Review dependencies, rights and compatibility before importing.

The private CAS v6 contains 1819 unique objects; these are inventory counts, not GitHub availability. This first export contains six original code files from five Real ASCII archives. Private binary payloads now have an owner-only Google Drive mirror of the CAS v6 archives and separately stored originals. The mirror is not published to GitHub. Rights screening remains mandatory for any public export. Never claim that an index is a payload. Do not export embedded fonts, secrets, or third-party material without appropriate rights (font files are excluded from this export).

For Codex in another project, make the approved skills checkout available alongside the project and read its AGENTS.md and this index. Preserve the protected main/meta6 rule. New useful work must be saved as an immutable candidate in an authorized branch with a hash and index entry; when ChatGPT Library access exists, preserve the originals there too. Do not create an independent library or claim dual-write if one side was unavailable.

## Private mirror access
The owner must make the private mirror available to Codex through an authenticated local Google Drive sync or an explicitly authorized mount. Do not put Drive identifiers, credentials, private hashes or the private index into public GitHub. Do not assume cloud Codex can access a desktop-mounted drive.

Set META_ASSETS_MIRROR to the local mirror directory, or pass --mirror PATH. Use Python 3.9+:

```sh
python3 meta-assets/scripts/private_cas.py --mirror PATH find waterfall
python3 meta-assets/scripts/private_cas.py --mirror PATH get SHA256 --out PRIVATE_WORK_DIR
```

The reader reconstructs split payloads as needed, checks sizes and SHA-256, and never executes code. Standalone font export is blocked. The mirror is a snapshot of CAS v6 (not every later addition to the Library). Do not commit private extracted payloads to a public project. For cloud-only Codex without a private mount, request an authorized private repository or other authenticated storage connection.
