---
name: music-audacity-bridge
description: Offline CLI-Anything Audacity-style audio timeline editing for game music and sound effects; preserves existing MUSIC engines.
---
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

## ЗНАЧКИ, НЕ КВАДРАТИКИ — НИКАКИХ ПРИМИТИВОВ (обязательно, правило владельца 02.12.2026)
1) Никогда не используй примитивы (квадраты, прямоугольники, кубы-заглушки, круги-заглушки, плоские одноцветные полоски, простые кнопки без рисунка, плоские эффекты) вместо настоящих объектов — ни в мире, ни на карте, ни на мини-карте, ни в интерфейсе. 2) Каждый объект на карте обозначается узнаваемым значком, похожим на сам объект, нарисованным из ассетов игры. 3) При каждой работе с игрой сам ищи в ней примитивные решения на всех экранах и заменяй их на классные, интересные, графичные решения в стиле этой игры: рисованные значки и пиктограммы, живые анимированные эффекты со свечением и частицами, рисованные полоски и кнопки с откликом. Используй только ассеты и код, которые уже есть в игре. 4) Перед выдачей бот проверяет все экраны и карту: если найден хоть один примитив — исправь сам, потом выдавай. 5) Список «было → стало» сохраняй в прогрессе проекта. Полный текст: https://github.com/mpaykin1/meta6/blob/main/rules/01-stil-i-grafika/BEZ_PRIMITIVOV.md

ЗАКРЕПЛЁННЫЙ ЭКРАН. На телефоне страница, canvas, HUD и кнопки игры жёстко неподвижны: ничего не тянется, не прокручивается, не прыгает, не масштабируется, нет резинового отскока и белых полос — ни от джойстика, ни от двух пальцев, ни от поворота телефона. 3D-камера при этом плавно сопровождает героя; джойстик двигает только героя. Перед выдачей бот 20+ секунд двигает джойстик на iPhone (WebKit) и Android (Chromium) эмуляторах и проверяет: scrollX=scrollY=0, размер и положение canvas и кнопок не изменились ни на пиксель, нет залипших касаний. Провал — исправь сам, потом выдавай. Полный текст: https://github.com/mpaykin1/meta6/blob/main/fix.md (камера — по graf.md §26).
