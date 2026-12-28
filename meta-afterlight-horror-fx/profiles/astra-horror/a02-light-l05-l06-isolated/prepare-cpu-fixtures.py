from pathlib import Path
import argparse,hashlib,re
ap=argparse.ArgumentParser();ap.add_argument('--base',type=Path,required=True);args=ap.parse_args();base=args.base.resolve();r=Path(__file__).resolve().parent
src=(base/'r2-kiosk-cpu.mjs').read_bytes();assert hashlib.sha256(src).hexdigest()=='adacdd5e9373041701d6c4fd90d446099c036e5b7c42d796e6138b2fdf9743dc','exact combined CPU source required';s=src.decode()
s=s[:s.index(" if(new URLSearchParams(location.search).has('roof-proof'))window.roofFabricProbes")]
s=re.sub(r'from\s+([\'"])(\./[^\'"]+|\.\./[^\'"]+)\1',lambda m:'from '+repr(str((base/m.group(2)).resolve())),s)
common=(r/'cpu-common-tail.mjs').read_text()
for mode in ['audit','runtime','macro']:(r/f'generated-{mode}-scene.mjs').write_text(s+common+(r/f'cpu-{mode}-tail.mjs').read_text())
