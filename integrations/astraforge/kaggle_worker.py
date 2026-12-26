from pathlib import Path
import subprocess, json, hashlib
root=Path('/kaggle/working/meta-astraforge')
subprocess.run(['git','clone','--depth','1','--branch','meta/astraforge-integration','https://github.com/mpaykin1/skills.git',str(root)],check=True)
pipeline=root/'integrations/astraforge'
subprocess.run(['npm','install','--no-audit','--no-fund'],cwd=pipeline,check=True)
out=Path('/kaggle/working/models')
out.mkdir(exist_ok=True)
models=list(Path('/kaggle/input').rglob('*.glb'))
if not models: raise RuntimeError('No input GLB models attached')
results=[]
for model in models:
    key=hashlib.sha256(model.read_bytes()).hexdigest()
    target=out/key/'optimized.glb'
    code="""import {inspectGLB} from './inspect-glb.mjs'; import {optimizeGLB} from './optimize-glb.mjs'; const [src,lib,dst]=process.argv.slice(1); const original=await inspectGLB(src,lib); const candidate=await optimizeGLB(src,dst); console.log(JSON.stringify({original,candidate}));"""
    try:
        result=subprocess.run(['node','--input-type=module','-e',code,str(model),str(out/'originals'),str(target)],cwd=pipeline,check=True,capture_output=True,text=True)
        results.append(json.loads(result.stdout))
    except subprocess.CalledProcessError as e:
        results.append({'source':str(model),'error':e.stderr})
(out/'results.json').write_text(json.dumps(results,indent=2))
if not any(r.get('candidate',{}).get('ok') for r in results): raise RuntimeError('No smaller candidate produced')
