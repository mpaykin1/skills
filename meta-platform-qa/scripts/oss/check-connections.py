"""Read-only check of configured Gamealia stdio MCP and QAping HTTP MCP. Never print headers/account data."""
import argparse,json,os,subprocess,tomllib,urllib.request,urllib.error
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--config',default=str(Path.home()/'.config/meta-qa/codex/config.toml'));a=p.parse_args()
cfg=tomllib.loads(Path(a.config).read_text())['mcp_servers']
init={'protocolVersion':'2024-11-05','capabilities':{},'clientInfo':{'name':'meta-qa-connectivity','version':'1'}}
def rpc(method,params,id=None):
 obj={'jsonrpc':'2.0','method':method,'params':params}
 if id is not None:obj['id']=id
 return obj
def local(c):
 proc=subprocess.Popen([c['command'],*c.get('args',[])],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1)
 def call(obj):
  proc.stdin.write(json.dumps(obj)+'\n');proc.stdin.flush()
  if 'id' not in obj:return
  for ln in proc.stdout:
   try:res=json.loads(ln)
   except ValueError:continue
   if res.get('id')==obj['id']:return res
  raise RuntimeError('MCP process stopped')
 try:
  first=call(rpc('initialize',init,1));assert 'result' in first
  call(rpc('notifications/initialized',{}))
  r=call(rpc('tools/list',{},2));return len(r['result']['tools'])
 finally:proc.terminate()
def remote(c):
 headers={**c.get('http_headers',{}),'Accept':'application/json, text/event-stream','Content-Type':'application/json'}
 def call(obj):
  req=urllib.request.Request(c['url'],json.dumps(obj).encode(),headers,method='POST')
  with urllib.request.urlopen(req,timeout=15) as res:
   sid=res.headers.get('Mcp-Session-Id')
   if sid:headers['Mcp-Session-Id']=sid
   if res.status==202:return {}
   typ=res.headers.get('Content-Type','')
   if 'text/event-stream' in typ:
    for line in res:
     if line.startswith(b'data:'):
      j=json.loads(line[5:].strip())
      if j.get('id')==obj.get('id'):return j
    raise RuntimeError('MCP SSE ended')
   return json.load(res)
 r=call(rpc('initialize',init,1));assert 'result' in r
 headers['MCP-Protocol-Version']=r['result'].get('protocolVersion','2024-11-05')
 call(rpc('notifications/initialized',{}))
 r=call(rpc('tools/list',{},2));return len(r['result']['tools'])
for name,func in [('gamealia',local),('qaping',remote)]:
 try:print(json.dumps({'platform':name,'status':'connected','tools':func(cfg[name])}))
 except Exception as e:print(json.dumps({'platform':name,'status':'failed','error_type':type(e).__name__}))
