# R-infinite-vertical-worlds

- Source release 0.7.3 (`pluginrel_6b10ee4ca3388191a1c4918ba5e02852`) read; both active SKILL.md files had abbreviated no-primitives rule and lacked exact fixed-screen rule.
- Exact replacement rules and updated manifests 0.7.4 staged under `parallel/R-infinite-vertical-worlds/overlay/`:
- https://github.com/mpaykin1/skills/commit/3aaeed1a38fe6c14579e0f52e82ea0211fb7ad7d
- https://github.com/mpaykin1/skills/commit/6d5d3ee1f2a6e39d52029015cf94f971d425c506
- https://github.com/mpaykin1/skills/commit/9e7d3ecaf474c919d9bb3af09b21ef9a86b89b8f
- https://github.com/mpaykin1/skills/commit/926311d9122669ce315fb7762d54fdbec9ae4eea

- Added exact four-blob SHA-1 verification, manifest version check and byte-preserving deterministic ZIP packager: https://github.com/mpaykin1/skills/commit/156de45c31066f0d3ac5eb019bcbcf8d9b34b32e
- Added isolated push-only packaging workflow (no main, no schedule, contents read): https://github.com/mpaykin1/skills/commit/c79119cce52238a3cdbf35de73de12c53e157341

NEXT: read push workflow run for commit c79119cce52238a3cdbf35de73de12c53e157341. If green, obtain nested ivw-overlay-0.7.4.zip from artifact infinite-vertical-worlds-overlay-0.7.4, or run `python3 parallel/R-infinite-vertical-worlds/package-overlay.py /mnt/data/ivw-overlay-0.7.4.zip` from checkout. Publish via Plugin Creator update_plugin with expected_release_id above (recheck current release first; rebase overlay if changed). Read back both SKILL.md and verify exact full rules, verify version, then create done branch. No game assets or legacy snapshots modified. Publication not yet confirmed.
