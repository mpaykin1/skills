---
name: nexus-finish-bridge
description: Read-only reconciliation of META FINISH imports, dependency and goal conflicts; route one authorized task to the appropriate skill without competing with Codex.
---
# Nexus FINISH Bridge v0.1.0
META FINISH alone owns the canonical private ledger and exclusive claims. Read current /META ASSETS/meta-finish/TASKS.json and all known imports, verify their actual revisions. Run nexus_finish_queue.py against local copies. The output is a review candidate, NOT a new ledger or permission to execute.
1. Before selection, verify current open PRs, source revisions, existing owners, and Codex/ChatGPT work reservations. Pass confirmed project reservations; unknown overlap requires review. Exact normalized goals are a conservative duplicate signal, not proof of semantic equivalence.
2. Reconcile by stable ID; preserve existing records; imported records and patches must be applied only by META FINISH with a guarded single-writer transaction, read-back and history. No blind overwrite or lease bypass. A status of done does not satisfy dependency until independently verified.
3. Use next_review_candidates only after verifying authorization, actual source, current reservation and acceptance; then META FINISH claims one task exclusively. If no guarded claim available, retain candidates, do not start concurrent workers.
4. Resolve actual installed skill or pinned source for the selected task; reading is not execution. Preserve approved graphics and mechanics, and follow domain guards. Save actual changed files and checkpoints immediately in META ASSETS and authorized GitHub branch.
5. Return a sanitized handover to Codex only when genuinely blocked: stable task ID (private), precise revision, scope, attempted action, concrete blocker and next action. Codex must reconcile lease before writing. Never publish private ledger, raw automation IDs, or actual task output in public GitHub.
6. Nexus measures new accepted outputs, not candidate counts, reports or duplicate PRs. No schedule changes, new automation, paid services, main/meta6 writes, games or existing PR changes from this bridge. Coordinate with Blocker Recovery and checkpoint guard, but do not invoke recursively.
CLI: python nexus_finish_queue.py TASKS.json --import-file PLAN.import.json --reserve-project PROJECT. --verified-done accepts IDs already independently verified, not self-attestation. verify_queue.py uses synthetic records.
