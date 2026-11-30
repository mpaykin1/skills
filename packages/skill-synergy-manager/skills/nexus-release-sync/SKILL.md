---
name: nexus-release-sync
description: Mandatory current-release mirror checkpoint for META skills on GitHub and META ASSETS.
---
# Nexus release synchronization

This repository companion extends the existing installed Nexus OSS Evolution release parity gate; it is not a separate installed plugin. On each authorized author skill update, obtain the full paginated owned-plugin inventory and exact current release ID. Before finishing, save permitted source into immutable releases/<name>/<version>/ with SYNC.json, preserve prior versions, and update catalog-current.json and catalog.json using the real file paths. For private inputs and binaries with unknown rights use authorized private META ASSETS, not the public repository. Retain the full exclusion list and identify sanitized files. Do not mark complete when a file, dependency, live version, or runtime is unverified. Recheck current releases after the write because concurrent edits can advance a version. A changed release requires a new snapshot, never a silent overwrite of a prior release. Read back the commit, catalog and primary SKILL.md. Use a dedicated branch and PR, never main directly or meta6. If publication cannot finish, preserve the checkpoint and set out_of_sync with the exact blocker. Do not create additional schedules without permission.

Run python scripts/check_current_catalog.py against a checked-out sync branch. Optional --live-inventory points to a fresh locally obtained list of owned plugin name/version pairs, never credentials. It is a structural check, not proof of runtime or archive parity.
