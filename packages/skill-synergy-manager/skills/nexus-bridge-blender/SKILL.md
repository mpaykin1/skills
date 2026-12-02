---
name: nexus-bridge-blender
description: "Интеграционный вход/выход Skill Nexus для blender-model-animation-enhancer; экспорт реальных собственных ассетов и импорт ассетов других игровых скилов с SHA256 и защитой идентичности героя."
---

## Mandatory META CHECKPOINT GUARD v1.2
For project-changing work invoked through this entrypoint, apply the sibling `../meta-checkpoint-guard/SKILL.md` at the outer project boundary: restore before work, save before risk and after each meaningful stage, verify META ASSETS and authorized GitHub persistence, and preserve START_HERE.md and PROGRESS.json. Reuse the caller's already active guard; do not invoke it recursively. Read-only diagnostics do not authorize changes. Retain all existing constraints, quality gates, lease/CAS requirements and automation permissions.

# Skill Nexus — blender-model-animation-enhancer

Использовать для межскиловой передачи **существующих** артефактов игры. Этот мост не заменяет родной игровой движок и не утверждает, что модель или анимация была улучшена. Проверка целостности, типобезопасная передача GLB/PNG/JSON и адаптация в сцену выполняются реальным локальным Python-скриптом этого модуля.

Исходный файл должен быть произведён именно родным пайплайном скила. Нельзя создавать искусственную модель, менять утверждённого героя, подменять анимации или выдавать подготовленное описание за запуск внешнего Blender/Rapier/Three.js. Авторские права должны быть подтверждены.

При наличии конкретного source-файла отправить скилу `blender-model-animation-enhancer`:

`python skills/nexus-bridge-blender/bridge.py export --to TARGET --asset FILE --out HANDOFF --game GAME --character HERO --rights-owned`

При получении пакета от другого игрового скила:

`python skills/nexus-bridge-blender/bridge.py import --bundle HANDOFF --scene GAME_SCENE.json`

Обновление `GAME_SCENE.json` — рабочая интеграция **сценных данных**; живое использование в оригинальном игровом цикле требует отдельной проверки реального браузерного билда. Не засчитывать этот модуль как готовую интеграцию движков без запуска.
