#!/usr/bin/env python3
"""NeuTTS Mini 1 — клон голоса ТОЛЬКО с согласия владельца голоса (скилл golosa).

NeuTTS не говорит по-русски (9 языков: en fr de es pt it ko zh ja), поэтому для русских игр
основной путь — golosa.py. Этот файл — для английских версий игр (Playgama по умолчанию на английском).

Нужно (бесплатно): pip install neutts ; аккаунт Hugging Face, принять условия на странице
модели neuphonic/neutts-mini-1 и токен в HF_TOKEN. Лицензия NeuTTS Open License 1.1:
бесплатно и для продажи, пока годовой доход компании меньше 1 млн $ (см. references/LICENSES.md).

Согласие — файл рядом с записью голоса, <запись>.consent.json:
  {"speaker": "Имя Фамилия", "date": "2026-12-28",
   "consent": "Я, Имя Фамилия, разрешаю использовать мой голос для озвучки игр <какие>.",
   "wav_sha256": "<sha256 файла записи>"}
Без файла, с пустыми полями или с чужим отпечатком записи клон не запускается.
Голоса знаменитостей, актёров дубляжа, политиков и любых людей без их согласия — нельзя.

    python3 neutts_clone.py --ref voice.wav --ref-text "что сказано в записи" \\
        --text "The freezer knocks again. I unplugged it in May." --lang en --out line.wav
"""
import argparse, hashlib, json, os, sys

LANGS = {'en', 'fr', 'de', 'es', 'pt', 'it', 'ko', 'zh', 'ja'}


def check_consent(ref):
    p = os.path.splitext(ref)[0] + '.consent.json'
    if not os.path.exists(p):
        sys.exit(f'СТОП: нет согласия владельца голоса ({p}). Клон без согласия запрещён.')
    c = json.load(open(p, encoding='utf-8'))
    for k in ('speaker', 'date', 'consent', 'wav_sha256'):
        if not str(c.get(k, '')).strip():
            sys.exit(f'СТОП: в {p} пусто поле {k}.')
    if c['speaker'].split()[0].lower() not in c['consent'].lower():
        sys.exit('СТОП: в тексте согласия нет имени владельца голоса.')
    h = hashlib.sha256(open(ref, 'rb').read()).hexdigest()
    if h != c['wav_sha256']:
        sys.exit('СТОП: согласие выдано на другую запись (отпечаток sha256 не совпал).')
    return c


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--ref', help='запись голоса 5–8 с, моно wav (для клона)')
    a.add_argument('--ref-text', help='что сказано в записи')
    a.add_argument('--speaker', help='готовый голос NeuTTS вместо клона: amelia, oscar, …')
    a.add_argument('--text', required=True); a.add_argument('--lang', default='en'); a.add_argument('--out', required=True)
    o = a.parse_args()
    if o.lang not in LANGS:
        sys.exit(f'NeuTTS не говорит на «{o.lang}». Русский — через golosa.py.')
    if not o.ref and not o.speaker:
        sys.exit('Нужен --ref (клон с согласием) или --speaker (готовый голос NeuTTS).')
    if o.ref:
        c = check_consent(o.ref); print(f'согласие: {c["speaker"]}, {c["date"]}')
    from neutts import NeuTTSMini
    import soundfile as sf
    tts = NeuTTSMini(seed=0)
    if o.ref:
        tts.add_voice('clone', o.ref, o.ref_text, save_as=os.path.splitext(o.ref)[0] + '.mtv')
        wav = tts.infer(o.text, speaker='clone', language=o.lang)
    else:
        wav = tts.infer(o.text, speaker=o.speaker, language=o.lang)
    sf.write(o.out, wav, tts.sample_rate)
    print('готово:', o.out, '→ дальше тёплый тракт и ogg/mp3: python3 golosa.py encode', o.out, '<имя без расширения>')


if __name__ == '__main__':
    main()
