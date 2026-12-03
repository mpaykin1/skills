# META FINISH — public canonical ledger
Owner decision 2026-12-03: public GitHub is the single writable registry. No separate private registry or permission request for routine publication of owner-authorized project data. Credentials, access tokens, signed URLs, third-party personal data and other secrets never enter the ledger.
 
Repository: `mpaykin1/skills`
Branch: `lab/meta-finish-public-ledger`
Path: `meta-finish/ledger/TASKS.json`
[Open TASKS.json](TASKS.json).
 
## Mandatory execution contract
1. Every META FINISH, optimizer, Codex and cooperating executor starts by fetching the exact current file from this branch, not main, not a historical Library snapshot. Obtain the blob SHA returned by GitHub. The previous /META ASSETS/meta-finish/TASKS.json is a historical backup, not a writable queue. Do not write it, do not start another registry, and do not infer a Library version.
2. Review source imports by stable ID, verify dependencies, current checkpoints, acceptance, and ownership. Preserve existing records, history and project metadata. Imported tasks are discovered until verified. Never automatically mark a discovered task complete.
3. Only META FINISH writes the ledger. Before a task claim, obtain a fresh file and SHA, validate current status and dependencies; refuse another owner's non-expired lease. Expired leases require checking actual remote state first. Set owner to a unique run ID, leaseUntil to a bounded UTC time, status running, append history, increment revision. Submit the entire replacement via GitHub Contents update with the observed blob SHA. A successful response followed by exact readback is the claim. Never execute without a confirmed claim. No force push.
4. Every change (renewal, progress, release, completion, registration) is a fresh read + merge + conditional GitHub Contents update with the current SHA. A 409/422 or any uncertain response means stop, re-fetch, check owner and reconcile. Never overwrite an intervening update or assume the operation succeeded. Keep leases and task-specific status history. A revision number is not a storage CAS token.
5. The old optimizer Library CAS-number gate is not applicable to this GitHub backend; do not supply invented numbers. Continue using its read-only import/graph validation. The actual storage authorization is a fresh GitHub blob SHA and conditional write/readback, with the same import, lease and dependency checks; do not weaken them.
6. Finish one release-critical criterion, not documentation alone. Verify actual output, save assets/checkpoint as required and update the same ledger. Keep main/meta6, existing games and automation schedules unchanged unless expressly authorized. Do not publish secret credentials or restricted third-party material. 
7. A backup may be an immutable snapshot or a link to a Git commit; it must never be a second writable queue.
 
Migration: revision 7 (27 tasks) to revision 8 (125 tasks); 98 registered as discovered, two existing dependency patches applied, dependency graph valid. GitHub Contents stale blob SHA update was independently rejected with HTTP 409 on a disposable file. This establishes the storage mechanism, not game completion.
