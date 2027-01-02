# META Control Center R1

Independent source-neutral implementation inspired by the public Grok Build dashboard, status line, hooks, workflow journal, workspace checkpoints and code graph. It does not launch Grok, agents, paid models or remote automation. First-party inspiration is Apache-2.0; third-party Grok code is not copied. The only reused executable dependency is the existing MIT fflate 0.6.9 synchronous decoder, with unused asynchronous worker probe disabled, and license in FFLATE-LICENSE.txt.

## What's real
- Responsive standalone interface with local project creation/status, recorded evidence gates, a journal, checkpoint reference selection, import/export with SHA-256 chain and exact replay, actual A/B slider, and searchable skill/source graph. No external network or filesystem access during startup. The guarded packed payload is decoded losslessly with visible errors. The public default demo is a synthetic fixture; private snapshot builds use owner-authorized JSON and real preview files separately.
- Incremental scanner hashes actual sources; Markdown name references are documented references, not execution. Python uses AST, JavaScript uses SourceTextModule static parse (no evaluation). Only exact local resolvable imports are graph edges. Dynamic/unresolved/ambiguous edges remain unknown; this is not full tree-sitter symbol navigation. Installed source versions are distinct from the live registry; the UI labels both.
- dispatcher_snapshot.py reads the existing orchestrator's state, re-hashes saved-local objects and rejects corrupt references. It does not change jobs or infer publication/game acceptance. Integration test executes the actual existing dispatcher on an isolated synthetic adapter, twice: only one actual execution, correct readback, subsequent corruption rejected.
- hookctl.mjs supports local guarded journal I/O, read-only path containment and protected branch preflight, file SHA256/size at output and stop-gate actual artifact/proof readback. Host permissions and real domain tests remain independent; no arbitrary tool execution. Record evidence only when available.

## Build
    python build.py --output ControlDemo.html
    # With authorized private data only (not in public source):
    python build.py --seed seed.json --graph graph.json --registry registry.json --preview preview.json --output Control1.html

The private file embeds a compressed snapshot, not a live connector. Future refreshes should replace authorized snapshot data after real work, not create duplicate runners. Local status and checkpoint pointer do not pause remote jobs or restore files; the UI says so.

## Reproducible workflow
    node test-core.mjs
    python graph_scan.py /authorized/source/root graph-cache.json graph.json
    python test-dispatcher.py /authorized/orchestrator/dispatcher.py
    node hookctl.mjs init seed.json journal.json
    node hookctl.mjs append journal.json stage.begin payload.json
    node hookctl.mjs pre journal.json project-id stage-id /authorized/staging relative-output
    node hookctl.mjs hash /authorized/staging output.html
    node hookctl.mjs append journal.json stage.result receipt.json
    node hookctl.mjs stop-gate journal.json project-id stage-id /authorized/staging output.html proof.zip
    python dispatcher_snapshot.py /authorized/library run-id snapshot.json

stage.result PASS requires matched request hash, actual artifact size/SHA, proof SHA and all required recorded gates. stop-gate checks the exact staged artifact and proof bytes. A scoped PASS is not full approval; full acceptance requires every explicit gate, including art and physical device. Hash chains detect tampering but are not signatures/authentication. Host cannot infer that an external receipt is true merely because a hash matches. Restore pointer does not overwrite an actual asset. Do not replay actions from imported journal. No owner-supplied private snapshot, source asset or image is included in this module.

## Boundaries
Native browser both orientations and explicit restricted startup proven on the private dashboard; physical iPhone not tested. Live start/stop/control of remote tasks, entire codebase symbol resolution, and global host enforcement are not implemented. Root orchestration must respect the real user's pause/priority rules and confirmations.
