# golosa — голоса для игр

Озвучка персонажей браузерных игр бесплатно и офлайн: голос по зерну, эмоции, эхо места, файлы ogg + mp3, проигрыватель со звуком на iPhone, бот слушает каждую реплику. Главный файл: [skills/golosa/SKILL.md](skills/golosa/SKILL.md).

Быстрый старт:
```
pip install "setuptools<81" piper-tts pyworld sherpa-onnx soundfile numpy
skills/golosa/scripts/get_models.sh --check
python3 skills/golosa/scripts/golosa.py bank skills/golosa/assets/demo/lines.json /tmp/voices
python3 skills/golosa/scripts/check.py /tmp/voices
```
