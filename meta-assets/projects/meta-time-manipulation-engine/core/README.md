# META Time Manipulation Engine — core 0.1.0 (CPU candidate)

Original ES module. Dependency-free; no executable engine, third-party media or models fetched.
Use the same module in an offline bundled HTML or Node test. No wall-clock use in simulation.

## Host contract

- Constructor: new TemporalEngine({capture, restore, validate, simulate, stepHz:60,
  capacity:600, limitBytes:16777216, keyInterval:30, strictIsolation:true}).
- capture(zoneId, objectIds) synchronously returns ArrayBuffer or ArrayBufferView containing
  the complete reversible state: stable IDs/existence, transforms, velocity, animation clock,
  constraints, randomly generated state, local event IDs/lifecycle, any other simulation state.
  Typed bytes copied; no quantization. Empty snapshots are legal, null/undefined not legal.
- restore(zoneId, objectIds, bytes:Uint8Array) synchronously sets exact state. Must be idempotent:
  create only missing identities, update existing identities instead of creating a duplicate,
  remove identities not present in snapshot; include physics broad-phase/contact and animation
  clock synchronization appropriate to the host. No irreversible external side effects.
- validate(zoneId, objectIds) must return true for valid state. Verify occupancy/collision, including
  nonrewindable terrain/actors and other zones. Reject invalid exact restores; do not nudge
  into a newly invented state and call that exact rewind.
- simulate(zoneId, objectIds, dt, inputBytes, localTick) advances a single fixed step. Host owns
  physics, animation, rendering and collision. Deterministic input/events and RNG state
  must be part of the state. Outside scope mutations are forbidden.
- registerZone("bridge",{objects:["bridge","fragment-slot-1"],rate:1,capacity:600,limitBytes:...})
  stores initial tick 0. Scope IDs must be unique and nonoverlapping across zones; use fixed
  slots or a registered region actor whose binary snapshot lists its dynamic children.
- setRate(id,-1) rewind; setRate(id,0) freeze; setRate(id,0.5) slow; setRate(id,2) accelerate.
  Rates are fixed-point Q16; [-16,16] validated. Changing rates resets fractional accumulator.
  step(inputBytes) is one wall-clock simulation tick, NOT requestAnimationFrame itself.
  Implement a fixed wall-step accumulator outside the engine. Returns per-zone status
  {id,ok,moved,tick,oldestTick,newestTick,frames,bytes,rawBytes,branch,rate,error}.
- seek(id,tick) transactionally restores retained history; true only if validated and the host
  capture exactly equals target bytes. False leaves live state and cursor unchanged. Future
  frames remain available until the first successful positive-rate simulation, which branches.
- resume(id,rate=1) selects positive rate. snapshot(id,tick) returns independent bytes.
  echo(id,fromExclusive,toInclusive) returns independent input records for replay; it does
  NOT automatically spawn a player copy or replay an external action. For an echo, host
  registers a unique actor and defines separate interaction/event policies. Do not reissue
  network/payment/analytics or other irreversible effects during seek, rollback, or echo.
- history(id) returns retained tick bounds, bytes and branch counter.

## Safety properties and limitations

Every substep captures live state, applies simulation/restore, runs host validation and exact
comparison, then commits. Strict isolation snapshots other registered zones, detecting mutations
outside of scope. Each failed substep rolls back independently; a previously committed
zone in the same wall tick is not rolled back. If rollback itself cannot restore and validate
the original state, the engine permanently halts. Host must supply a transactional, synchronous
state adapter. This is not a general 3D physics engine and does not detect collisions by itself.
A nonrewound obstacle changing position outside the history can make historical state impossible:
the correct outcome is a blocked rewind.

Keyframes are exact typed bytes; delta frames consist of XOR changed byte runs with bounded
varints. Variable state length or non-beneficial deltas use keyframes. On history eviction,
the first surviving delta is promoted to an exact keyframe; reverse cannot cross the oldest
retained tick. Accounting is the exact payload+input byte lengths plus fixed 32 B logical
metadata per record, NOT total JS heap or temporary rollback memory. Strict mode takes temporary
snapshots of all zones; optimize capture/restore and benchmark on target devices before production.
The global history budget is strict: one zone evicts its own oldest history; it does not delete
another zone's history, and rejects a new frame if the current snapshot cannot fit.

Run:
  node time-engine-core/test-time-core.mjs
Proof: proof.json. 10 test groups, actual fixed-step 3D spheres and gravity, collision impulse
and contact validation, 190 matched replay SHA and independently captured live host SHA,
stable spawn/removal event IDs, branch replay, time rates, blocked collision transaction,
scope isolation, bounded memory, malformed deltas, variable-length snapshots, rollback fail-closed.
No WebGL, browser, mobile device, production game, or FPS claim.

## Source-informed design (not copied code)

- DGoblot / GodotTimeRewinderDelta, MIT, source ref 328aa57b672828df97eee8880221e92d97ebe425.
  Inspected main time_rewinder_delta.gd and rewind_property.gd: physics tick history,
  keyframe/delta block ring, staging to prevent old/new block combination, per-node suspension
  during rewind. Their quantized numeric deltas are not used here; this original implementation
  uses exact byte XOR and transactional validation. Root LICENSE SHA256
  175bbddf04a2f939229d4b4dff9d5dd3b53926a1d5379e04cd03e1b44af78f23.
  https://github.com/DGoblot/GodotTimeRewinderDelta
- ColinThePanda / GodotTimeRewinderPlugin, MIT, commit c2e21ad800a9a5dd89f2db4c5604a9e715a0d8f0.
  Inspected rewinder.gd: tracked property record/pop and variable-speed accumulator.
  Our independent fixed wall-tick Q16 accumulator avoids render-frame-rate dependent pop logic.
  Root LICENSE SHA256 f7a730358c72166d38d52c8431ecf191f16ab2ed60d64f3713e1bf5bfac4f58a.
  https://github.com/ColinThePanda/GodotTimeRewinderPlugin
- jzwood / FPP Causality Paradox, MIT copyright 2017 Jake Wood Inc.
  Source ref eecf52584ef74dffe6dc9850262fcaa8c85c0606. Inspected src/game/js/gameComponents/player.js
  recording and rewind/playback state; past self collaboration as high-level design.
  Our echo is explicit input log and doesn't implicitly spawn or duplicate players.
  Root LICENSE SHA256 36ec61df51d8fecd033c4a0a516a0b348b26c3c67b2b4076f10a5405c88fea78.
  https://github.com/jzwood/FPP

Three upstream license texts saved for reference. No third-party assets or audio fetched.
No third-party source copied into the original implementation.

