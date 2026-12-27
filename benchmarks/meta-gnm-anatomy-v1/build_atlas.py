import pathlib,json,hashlib
p=pathlib.Path(__file__).resolve().parent
template=(p/'atlas-template.html').read_text()
for label in ('HQ','Compact'):
 data=(p/'proof'/f'{label}.json').read_text()
 out=p/'proof'/f'META-GNM-Head-Atlas-{label}.html'
 out.write_text(template.replace('/*DATA*/',data))
 print(out.name,len(out.read_bytes()),hashlib.sha256(out.read_bytes()).hexdigest())
