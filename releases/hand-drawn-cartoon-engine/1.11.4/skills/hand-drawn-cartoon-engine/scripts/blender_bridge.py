"""Launch a genuine Blender process, then reuse the existing full-cel packer."""
import argparse, hashlib, json, shutil, subprocess, tempfile
from pathlib import Path
from opentoonz_bridge import pack

def run(source, config, output, blender='blender'):
    exe=shutil.which(blender)
    if not exe: raise RuntimeError('BLOCKED_RUNTIME: Blender executable absent')
    source=Path(source).resolve(); output=Path(output).resolve()
    if source.suffix.lower()!='.blend' or not source.is_file(): raise ValueError('Author-approved .blend required')
    if output.exists(): raise ValueError('Output already exists')
    cfg=json.loads(Path(config).read_text(encoding='utf8'))
    if cfg.get('approved') is not True: raise ValueError('Explicit approval required')
    digest=hashlib.sha256(source.read_bytes()).hexdigest()
    cfg['source']=f'{source.name}:sha256:{digest}'
    with tempfile.TemporaryDirectory() as td:
        tmp=Path(td); raw=tmp/'raw'; meta=tmp/'config.json';meta.write_text(json.dumps(cfg),encoding='utf8')
        script=Path(__file__).with_name('blender_gp_export.py').resolve()
        subprocess.run([exe,'--background','--disable-autoexec',str(source),'--python-exit-code','1','--python',str(script),'--',str(meta),str(raw)],check=True,timeout=1800)
        if hashlib.sha256(source.read_bytes()).hexdigest()!=digest: raise RuntimeError('Input modified')
        return pack(raw,json.loads((raw/'meta.json').read_text(encoding='utf8')),output)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('config');p.add_argument('output');p.add_argument('--blender',default='blender');a=p.parse_args();run(a.source,a.config,a.output,a.blender)
