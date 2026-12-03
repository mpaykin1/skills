# R-meta-games-catalog-updater

- Read ChatGPT plugin version 1.2.5, ID plugins_6b03c80fdad08191a746aad41b5b122a, release pluginrel_6b10dd0521f881919ad49c53bc50c191. Both exact blocks absent in both SKILL.md files.
- Overlay ZIP builder (both full rules, manifests version 1.2.6): https://github.com/mpaykin1/skills/commit/8b79270c8e81fff4a2057052bf3d1648363dc1d1
- Update not published: plugin update requires a host-uploaded archive; inline data URI was rejected with INVALID_ARGUMENT. No done branch.

NEXT: Read current plugin release again. If still 1.2.5, retrieve the four files listed in parallel/R-meta-games-catalog-updater-overlay.py, run the builder against extracted plugin root, use an actual host-uploaded overlay ZIP with update_plugin and expected_release_id. Re-read both SKILL.md and confirm full exact blocks, version and release. If current version changed, check rules and adapt the builder to the new release without overwriting concurrent changes. Only then create done branch. Do not change main, lab, or game files.
