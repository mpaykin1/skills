from pathlib import Path
import sys, json, zipfile
root=Path(sys.argv[1]); out=Path(sys.argv[2]); rules=Path(__file__).with_name('rules.md').read_text(encoding='utf-8').strip()
a,b=rules.rsplit('\n\nЗАКРЕПЛЁННЫЙ ЭКРАН.',1); b='ЗАКРЕПЛЁННЫЙ ЭКРАН.'+b
paths=['skills/meta-checkpoint-guard/SKILL.md','skills/meta-live-html-standard/SKILL.md','skills/sprite-stacking-grunge/SKILL.md']
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for rel in ['plugin.json','.codex-plugin/plugin.json']:
        raw=(root/rel).read_text(encoding='utf-8'); manifest=json.loads(raw); assert manifest['name']=='sprite-stacking-grunge'; z.writestr(rel,raw)
    for rel in paths:
        s=(root/rel).read_text(encoding='utf-8'); assert s.startswith('---\n'); i=s.index('\n---\n',4)+5
        add=[]
        for block,heading in [(a,'ЗНАЧКИ, НЕ КВАДРАТИКИ'),(b,'ЗАКРЕПЛЁННЫЙ ЭКРАН')]:
            if block not in s:
                if heading in s: raise ValueError('Review partial existing rule: '+rel)
                add.append(block)
        if add: s=s[:i]+'\n'+'\n\n'.join(add)+'\n'+s[i:]
        assert s.count(a)==1 and s.count(b)==1
        z.writestr(rel,s)
print(out)
