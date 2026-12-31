"""Paired real native/VM test-runner elapsed times on same actual 32-event packet.
Reports implementation/harness timings, not language or vendor superiority."""
import subprocess,time,json,re,os
from pathlib import Path
cmd=['blood','test','--offline','--timeout','180','--slowest','1','-k','VM bounded actual segment 000']
runs=[]
for i in range(5):
 for k in (['native','vm']if i%2==0 else ['vm','native']):
  t=time.perf_counter();p=subprocess.run(cmd+['--engine',k]+(['--release']if k=='native'else[]),capture_output=True,text=True);ms=(time.perf_counter()-t)*1000
  out=p.stdout+p.stderr;assert p.returncode==0 and 'passed=1 failed=0' in out,out
  tt=re.search(r'(?m)^\s*(\d+) ms\s+VM bounded actual segment 000',out)
  runs.append({'round':i,'engine':k,'wallMs':ms,'reportedTestMs':int(tt[1])if tt else None,'output':out})
Path('paired-blood-timing.json').write_text(json.dumps({'sameActualEvents':32,'genericMutantsPerRun':128,'runs':runs,'scope':'actual test harness elapsed, native release vs VM, no production speed claim'},indent=2)+'\n')
print([(r['engine'],round(r['wallMs'],2),r['reportedTestMs'])for r in runs])
