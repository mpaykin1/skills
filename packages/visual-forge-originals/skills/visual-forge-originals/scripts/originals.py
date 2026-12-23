#!/usr/bin/env python3
"""Все исходники Afterlight и Winter Noir (сжаты в один архив). Примеры:
  originals.py unpack                          распаковать (один раз, ~140 МБ во временную папку)
  originals.py list                            все сцены-первоисточники
  originals.py find makeGarden                 где встречается имя, модель, файл
  originals.py scene ИМЯ.html --out файл.html  восстановить сцену байт в байт
  originals.py noir ...                        родной winter_vault.py (sources, group, object, script)
  originals.py after ...                       родной source_vault.py (list, symbol, script, html, atlas)
  originals.py arch ...                        родной architecture_vault.py (find, inspect, export)
  originals.py encounter --scene lightning --weapon coil --out файл.html   родной генератор 4 сцен
"""
import lzma,os,re,shutil,subprocess,sys,tarfile,tempfile
from pathlib import Path
A=Path(__file__).resolve().parents[1]/'assets/originals.tar.xz'
ROOT=Path(os.environ.get('VF_ORIGINALS') or Path(tempfile.gettempdir())/f'visual-forge-originals-{os.getuid() if hasattr(os,"getuid") else "u"}')
W,H=ROOT/'skills/winter-noir',ROOT/'skills/meta-afterlight-horror-fx'
def unpack():
    if (ROOT/'.ready').exists():return
    shutil.rmtree(ROOT,ignore_errors=True);ROOT.mkdir(parents=True,mode=0o700)
    with lzma.open(A) as f,tarfile.open(fileobj=f,mode='r|') as t:t.extractall(ROOT,filter='data')
    (ROOT/'.ready').write_text('ok')
def run(base,script,args):return subprocess.run([sys.executable,str(base/'scripts'/script),*args],cwd=base).returncode
def out(base,script,args):return subprocess.run([sys.executable,str(base/'scripts'/script),*args],cwd=base,capture_output=True,text=True).stdout
def noir():return [l.split('\t') for l in (W/'winter-noir-vault/catalog.tsv').read_text(encoding='utf8').splitlines()[1:]]
def main():
    a=sys.argv[1:]
    if not a or a[0] in('-h','--help'):print(__doc__);return 0
    unpack();c,r=a[0],a[1:];r=[str(Path(x).resolve()) if i and r[i-1]=='--out' else x for i,x in enumerate(r)]
    if c=='unpack':print(ROOT);return 0
    if c=='list':
        seen=set();print('— Winter Noir —')
        for i,k,b,n in noir():
            if k=='scene' and i not in seen:seen.add(i);print(f'{int(b)//1024:>6} КБ  {n}')
        print('— Afterlight —')
        for l in out(H,'source_vault.py',['list']).splitlines():
            n,i,*_=l.split('\t')
            if i not in seen:seen.add(i);print('           '+n)
        return 0
    if c=='find':
        q=r[0].lower()
        for i,k,b,n in noir():
            if q in n.lower():print(k,n,i)
        for l in (H/'architecture-mechanisms/catalog.tsv').read_text(encoding='utf8').splitlines():
            if q in l.lower():print('arch',l)
        for l in (H/'source-vault/symbols.tsv').read_text(encoding='utf8').splitlines():
            if q in l.lower():print('symbol',l[:200])
        return 0
    if c=='scene':
        names={n for _,k,_,n in noir() if k=='scene'};return run(W,'winter_vault.py',['scene',*r]) if r[0] in names else run(H,'source_vault.py',['html',*r])
    t={'noir':(W,'winter_vault.py'),'after':(H,'source_vault.py'),'arch':(H,'architecture_vault.py'),'encounter':(W,'build_encounter.py')}.get(c)
    if not t:print(__doc__);return 2
    return run(*t,r)
if __name__=='__main__':sys.exit(main())
