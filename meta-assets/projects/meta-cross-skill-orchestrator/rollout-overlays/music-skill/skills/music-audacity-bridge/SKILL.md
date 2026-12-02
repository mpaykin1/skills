---
name: music-audacity-bridge
description: Offline CLI-Anything Audacity-style audio timeline editing for game music and sound effects; preserves existing MUSIC engines.
---

## META CROSS-SKILL ORCHESTRATOR v0.1.2 — project entry
Before any authorized game-project work, use the installed `meta-cross-skill-orchestrator` skill; if unavailable, read https://github.com/mpaykin1/skills/blob/09d541a9d9b1352fcabb8e12a0c30d73698228e5/meta-assets/projects/meta-cross-skill-orchestrator/SKILL.md. Reuse the project/stage run_id and checkpoint. Assess every current owner-authored skill, execute applicable tasks in dependency order with real available tools, deduplicate target ownership, and never fan out from a child invocation. Preserve original assets, models, animations, protected branches and authorized scope. Save validated actual code/assets through META ASSETS and sandbox GitHub and verify readback. When no executor is available, mark blocked; do not fabricate invocation. This hook applies only to authorized game-project work and does not grant permission for unrelated operations, publishing, paid tools, or background tasks.

# Audacity CLI bridge
Source https://github.com/HKUDS/CLI-Anything/tree/34f519533bc175d2fe287ab8316b0dd99bb9cc43/audacity/agent-harness
Installer and workflow are proposed in https://github.com/mpaykin1/skills/pull/7; not merged or verified. The pinned harness renders via its own Python WAV DSP, NOT native Audacity. Native Audacity installation is not needed for this backend. Never call it native Audacity editing or claim .aup3 compatibility. Use only PCM WAV; non-WAV presets in upstream can write WAV bytes under the wrong extension. Keep source WAV immutable, preconvert with existing FFmpeg to stereo PCM16 48kHz; avoid internal resampling. Use original or licensed inputs.
Pipeline: NotaGen/Magenta/Music21/Mido/MuseScore -> FluidSynth/Salamander -> Audacity-style timeline (trim, align, gain, labels, SFX and track assembly) -> Pedalboard for scene acoustics -> Librosa checks -> SoundFile for exact sample loop boundaries -> FFmpeg for delivery masters -> Tone.js/loop player. Never normalize stems independently or use lossy output as a sample-exact loop. Preserve motif, phase, meter, BPM, sample offset and chapter ID. Avoid clipping and validate non-silence and correct WAV headers; use existing native audio tools for high-quality time stretch and effects. Do not run Python DSP in game frame.
Run in disposable workspace with absolute paths, --json, and source/output separation. Example:
```sh
cli-anything-audacity --json project new --sample-rate 48000 --channels 2 -o /absolute/job/project.json
cli-anything-audacity --json --project /absolute/job/project.json track add --name SFX
cli-anything-audacity --json --project /absolute/job/project.json clip add 0 /absolute/job/source.wav --start 0
cli-anything-audacity --json --project /absolute/job/project.json export render /absolute/job/mix.wav --preset wav
```
Inspect actual PCM samples and verify timeline. If backend unavailable keep existing FFmpeg/SoundFile pipeline. No claim of live integration without actual game output.
