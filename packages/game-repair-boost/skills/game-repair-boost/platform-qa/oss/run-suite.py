"""Read-only diagnostics on a local standalone game, no upload, publishing or payment."""
import argparse, json, os, subprocess, sys
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('game',type=Path)
p.add_argument('--start',default='#play')
p.add_argument('--chromium',default=os.getenv('CHROME_PATH'))
p.add_argument('--timeout',type=int,default=90)
p.add_argument('--connections',action='store_true')
a=p.parse_args()
root=Path(__file__).resolve().parent
game=a.game.resolve()
if not game.is_file():p.error('missing game HTML')
common=['--chromium',a.chromium] if a.chromium else []
def run(name,cmd,check):
    try:
        r=subprocess.run(cmd,cwd=root,capture_output=True,text=True,timeout=a.timeout)
        try:data=json.loads(r.stdout)
        except ValueError:data=None
        status=check(data) if r.returncode==0 and data is not None else 'BLOCKED'
        return {'tool':name,'status':status,'exit_code':r.returncode,'data':data,'stderr':r.stderr[-1000:] if status=='BLOCKED' else ''}
    except (OSError,subprocess.TimeoutExpired) as exc:
        return {'tool':name,'status':'BLOCKED','error':type(exc).__name__}
def browser_check(data):
    if not isinstance(data,list) or len(data)!=3:return 'BLOCKED'
    if any(r.get('probe_error') for r in data):return 'BLOCKED'
    if any(r.get('page_errors') for r in data if r['tool']=='axe'):return 'FINDINGS'
    if any(r.get('page_errors') or not r.get('instrumentation') for r in data if r['tool']=='webgl-lint'):return 'FINDINGS'
    if any(r.get(phase,{}).get('violations') for r in data for phase in ('start','gameplay')):return 'FINDINGS'
    return 'PASS_SCOPED'
py=sys.executable
results=[
 run('browser-audit',[py,str(root/'browser-audit.py'),str(game),'--start',a.start,*common],browser_check),
 run('webgl-lint-selfcheck',[py,str(root/'lint-selfcheck.py'),*common],lambda d:'PASS_SCOPED' if d.get('validClear') and d.get('invalidCallRejected') else 'FINDINGS'),
 run('spector',[py,str(root/'spector-probe.py'),str(game),'--start',a.start,*common],lambda d:'PASS_SCOPED' if d.get('capture',{}).get('drawCalls',0)>0 and not d.get('page_errors') else 'FINDINGS'),
 run('qaping-replay-core',['node',str(root/'replay-core.cjs')],lambda d:'PASS_SCOPED' if d.get('deterministic') and d.get('finalNeutral') and d.get('invalidButtonRejected') else 'FINDINGS')
]
if a.connections:
    # The existing connection probe emits only sanitized status objects.
    try:
        r=subprocess.run([py,str(root/'check-connections.py')],capture_output=True,text=True,timeout=a.timeout)
        data=[json.loads(line) for line in r.stdout.splitlines() if line.strip()]
        results.append({'tool':'mcp-connections','status':'PASS_SCOPED' if r.returncode==0 and len(data)==2 and all(x.get('status')=='connected' for x in data) else 'BLOCKED','data':data})
    except (OSError,ValueError,subprocess.TimeoutExpired) as exc:results.append({'tool':'mcp-connections','status':'BLOCKED','error':type(exc).__name__})
print(json.dumps({'scope':'local diagnostics; no certification','results':results,'not_run':['Lighthouse CI (serve via loopback first)','external reviews','real device testing','full game walkthrough','Windows controller replay']},ensure_ascii=False,indent=2))
sys.exit(2 if any(x['status']=='BLOCKED' for x in results) else 1 if any(x['status']=='FINDINGS' for x in results) else 0)
